import { Router } from 'express';
import type { Request, Response } from 'express';
import {
  scanAllSkills,
  getSkillDetail,
  createSkill,
  updateSkill,
  deleteSkill,
} from '../services/skill-scanner.js';
import { serializeFrontmatter } from '../services/frontmatter.js';
import { previewMerge } from '../services/merge-service.js';
import type {
  CreateSkillRequest,
  UpdateSkillRequest,
  MergeRequest,
} from '../types/skill.js';

const router = Router();

// GET /api/skills — list all skills with optional filters
router.get('/', async (req: Request, res: Response) => {
  try {
    let skills = await scanAllSkills();

    const { q, type, tags, sort } = req.query;

    // Text search
    if (typeof q === 'string' && q.trim()) {
      const query = q.toLowerCase();
      skills = skills.filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.tags.some((t) => t.toLowerCase().includes(query))
      );
    }

    // Type filter
    if (type === 'skill' || type === 'command') {
      skills = skills.filter((s) => s.type === type);
    }

    // Tags filter
    if (typeof tags === 'string' && tags.trim()) {
      const filterTags = tags.split(',').map((t) => t.trim().toLowerCase());
      skills = skills.filter((s) =>
        filterTags.some((ft) =>
          s.tags.some((st) => st.toLowerCase().includes(ft))
        )
      );
    }

    // Sort
    if (sort === 'modified') {
      skills.sort(
        (a, b) =>
          new Date(b.lastModified).getTime() -
          new Date(a.lastModified).getTime()
      );
    } else if (sort === 'type') {
      skills.sort((a, b) => a.type.localeCompare(b.type));
    }
    // default: already sorted by name

    res.json(skills);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// GET /api/skills/:id — get full skill detail
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const detail = await getSkillDetail(req.params.id as string);
    if (!detail) {
      res.status(404).json({ error: 'Skill not found' });
      return;
    }
    res.json(detail);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// POST /api/skills — create a new skill
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, type, frontmatter, body } = req.body as CreateSkillRequest;
    if (!name || !type) {
      res.status(400).json({ error: 'name and type are required' });
      return;
    }
    const content = serializeFrontmatter(frontmatter, body);
    const id = await createSkill(name, type, content);
    res.status(201).json({ id });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// PUT /api/skills/:id — update a skill
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { frontmatter, body } = req.body as UpdateSkillRequest;
    const content = serializeFrontmatter(frontmatter, body);
    await updateSkill(req.params.id as string, content);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// DELETE /api/skills/:id — delete a skill
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await deleteSkill(req.params.id as string);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// POST /api/skills/merge — preview or execute merge
router.post('/merge', async (req: Request, res: Response) => {
  try {
    const { sourceId, targetId, strategy, newName } =
      req.body as MergeRequest;

    if (!sourceId || !targetId || !strategy || !newName) {
      res.status(400).json({
        error: 'sourceId, targetId, strategy, and newName are required',
      });
      return;
    }

    const preview = await previewMerge(
      sourceId,
      targetId,
      strategy,
      newName
    );

    // If execute flag is set, create the merged skill
    if (req.query.execute === 'true') {
      const content = serializeFrontmatter(preview.frontmatter, preview.body);
      const id = await createSkill(newName, 'skill', content);
      res.json({ id, preview });
    } else {
      res.json(preview);
    }
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

export default router;
