import { Router } from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import {
  loadDiscoveryStore,
  saveDiscoveryStore,
  getRecommendations,
  updateRecommendationStatus,
  addJob,
  updateJob,
  hasRunningJob,
  isStale,
  getLatestJob,
} from '../services/discovery-store.js';
import {
  buildUserProfile,
  inferCategories,
  discoverSkills,
  rankRecommendations,
  fetchSkillContent,
} from '../services/discovery-ai.js';
import { createSkill } from '../services/skill-scanner.js';
import { serializeFrontmatter } from '../services/frontmatter.js';
import type {
  DiscoveryRequest,
  RecommendationActionRequest,
} from '../types/discovery.js';

const router = Router();

// GET /api/discovery/status
router.get('/status', async (_req: Request, res: Response) => {
  try {
    const store = await loadDiscoveryStore();
    const latestJob = await getLatestJob();
    res.json({
      lastUpdated: store.lastUpdated,
      isStale: isStale(store),
      totalRecommendations: store.recommendations.length,
      newCount: store.recommendations.filter((r) => r.status === 'new').length,
      savedCount: store.recommendations.filter((r) => r.status === 'saved')
        .length,
      latestJob,
      hasProfile: !!store.userProfile,
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// GET /api/discovery/recommendations
router.get('/recommendations', async (req: Request, res: Response) => {
  try {
    const filter = req.query.filter as
      | 'new'
      | 'saved'
      | 'dismissed'
      | undefined;
    const recs = await getRecommendations(filter);
    res.json(recs);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// POST /api/discovery/run — trigger discovery (fire-and-forget background)
router.post('/run', async (req: Request, res: Response) => {
  try {
    if (await hasRunningJob()) {
      res.json({ jobId: '', status: 'already_running' });
      return;
    }

    const { query } = req.body as DiscoveryRequest;
    const jobId = crypto.randomUUID().slice(0, 8);

    await addJob({
      id: jobId,
      status: 'running',
      query,
      startedAt: new Date().toISOString(),
    });

    // Respond immediately
    res.json({ jobId, status: 'started' });

    // Background discovery process
    (async () => {
      try {
        // Phase 1: Build user profile
        const profile = await buildUserProfile();
        const categories = await inferCategories(profile);
        profile.inferredCategories = categories;

        // Phase 2: Discover skills from web
        const discovered = await discoverSkills(profile, query);

        // Phase 3: Rank and generate recommendations
        const recommendations = await rankRecommendations(discovered, profile);

        // Phase 4: Merge into store
        const store = await loadDiscoveryStore();
        store.userProfile = profile;

        // Add new discovered skills
        for (const skill of discovered) {
          if (!store.discovered[skill.id]) {
            store.discovered[skill.id] = skill;
          }
        }

        // Merge recommendations: preserve user actions on existing ones
        const existingStatuses = new Map(
          store.recommendations.map((r) => [r.skillId, r.status])
        );
        for (const rec of recommendations) {
          const existing = existingStatuses.get(rec.skillId);
          if (existing && existing !== 'new') {
            rec.status = existing;
          }
        }
        store.recommendations = recommendations;

        await saveDiscoveryStore(store);
        await updateJob(jobId, {
          status: 'completed',
          completedAt: new Date().toISOString(),
          resultCount: recommendations.length,
        });
      } catch (err) {
        await updateJob(jobId, {
          status: 'failed',
          completedAt: new Date().toISOString(),
          error: String(err),
        });
      }
    })();
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// GET /api/discovery/jobs/:id
router.get('/jobs/:id', async (req: Request, res: Response) => {
  try {
    const store = await loadDiscoveryStore();
    const job = store.jobs.find((j) => j.id === req.params.id);
    if (!job) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// PUT /api/discovery/recommendations/:skillId
router.put('/recommendations/:skillId', async (req: Request, res: Response) => {
  try {
    const { action } = req.body as RecommendationActionRequest;
    const skillId = String(req.params.skillId);

    if (action === 'install') {
      const store = await loadDiscoveryStore();
      const rec = store.recommendations.find((r) => r.skillId === skillId);
      if (!rec) {
        res.status(404).json({ error: 'Recommendation not found' });
        return;
      }

      // Try to fetch full content from source URL
      let body: string;
      try {
        if (rec.skill.sourceUrl) {
          const fetched = await fetchSkillContent(rec.skill.sourceUrl);
          // If fetched content looks like a skill file (has frontmatter), use it directly
          if (fetched.trim().startsWith('---')) {
            const slugName = rec.skill.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-');
            const id = await createSkill(slugName, rec.skill.type, fetched);
            await updateRecommendationStatus(skillId, 'installed');
            res.json({ success: true, installedSkillId: id });
            return;
          }
          // Otherwise use as body
          body = fetched;
        } else {
          body = rec.skill.previewContent || `# ${rec.skill.name}\n\n${rec.skill.description}`;
        }
      } catch {
        // Fetch failed — use preview content or stub
        body =
          rec.skill.previewContent ||
          `# ${rec.skill.name}\n\n${rec.skill.description}\n\n> Source: ${rec.skill.sourceUrl}`;
      }

      const content = serializeFrontmatter(
        { description: rec.skill.description, tags: rec.skill.tags },
        body
      );
      const slugName = rec.skill.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      const id = await createSkill(slugName, rec.skill.type, content);
      await updateRecommendationStatus(skillId, 'installed');
      res.json({ success: true, installedSkillId: id });
    } else {
      const status = action === 'save' ? 'saved' : 'dismissed';
      await updateRecommendationStatus(skillId, status);
      res.json({ success: true });
    }
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
