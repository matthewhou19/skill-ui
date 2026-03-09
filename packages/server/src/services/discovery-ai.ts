import crypto from 'crypto';
import { askClaudeJSON } from './claude-service.js';
import { scanAllSkills } from './skill-scanner.js';
import type {
  DiscoveredSkill,
  Recommendation,
  UserSkillProfile,
} from '../types/discovery.js';

/** Build a user profile from currently installed skills */
export async function buildUserProfile(): Promise<UserSkillProfile> {
  const skills = await scanAllSkills();

  const tagFrequency: Record<string, number> = {};
  for (const s of skills) {
    for (const tag of s.tags) {
      tagFrequency[tag] = (tagFrequency[tag] || 0) + 1;
    }
  }

  return {
    tagFrequency,
    skillNames: skills.map((s) => s.name),
    skillSummaries: skills.map((s) => `${s.name}: ${s.description}`),
    inferredCategories: [],
    builtAt: new Date().toISOString(),
  };
}

/** Ask Claude to infer workflow categories from the user's skill profile */
export async function inferCategories(
  profile: UserSkillProfile
): Promise<string[]> {
  const topTags = Object.entries(profile.tagFrequency)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 15)
    .map(([tag, count]) => `${tag} (${count})`)
    .join(', ');

  const prompt = `You are analyzing a user's Claude Code skill collection to understand their workflow patterns.

Here are their installed skills:
${profile.skillSummaries.slice(0, 30).join('\n')}

Their most-used tags: ${topTags}

Based on this, identify 3-8 workflow categories that describe what this user does.
Examples: "git workflow", "code review", "testing", "documentation", "devops", "web development"

Respond with ONLY a JSON array of strings. No other text.`;

  return askClaudeJSON<string[]>(prompt);
}

/**
 * Search the web for Claude Code skills relevant to the user's profile.
 * Uses Claude API with web_search tool.
 */
export async function discoverSkills(
  profile: UserSkillProfile,
  userQuery?: string
): Promise<DiscoveredSkill[]> {
  const focusClause = userQuery
    ? `The user is specifically looking for skills related to: "${userQuery}"\n\n`
    : '';

  const topTags = Object.entries(profile.tagFrequency)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([tag]) => tag)
    .join(', ');

  const prompt = `You are a Claude Code skill discovery assistant. Search the web to find useful Claude Code skills and commands that the user doesn't already have.

${focusClause}The user's current skill collection:
${profile.skillSummaries.slice(0, 20).join('\n')}

Their workflow categories: ${profile.inferredCategories.join(', ')}
Their top tags: ${topTags}

TASK:
1. Search the web for "Claude Code skills" repositories, skill collections, and community-shared skills on GitHub.
2. Look for skills that complement what the user already has.
3. Search for terms like: "claude code skills github", "claude code custom commands", ".claude/skills", "SKILL.md claude", "claude code slash commands"
4. For each skill you find, extract its key information.

Skills the user ALREADY has (do NOT recommend these): ${profile.skillNames.join(', ')}

Return a JSON array of discovered skills. Each item must have these exact fields:
- name: string (the skill name)
- description: string (what it does, 1-2 sentences)
- tags: string[] (relevant tags)
- sourceUrl: string (URL where it was found)
- sourceType: "github" | "community" | "blog" | "other"
- author: string (author or repo owner)
- popularity: number (estimated 1-100 based on stars/mentions)
- type: "skill" | "command"
- previewContent: string (the actual skill file content if you can find it, or empty string)

Find 5-15 skills. Respond with ONLY the JSON array. No explanation, no markdown fences.`;

  const raw = await askClaudeJSON<
    Array<{
      name: string;
      description: string;
      tags: string[];
      sourceUrl: string;
      sourceType: string;
      author: string;
      popularity?: number;
      type?: string;
      previewContent?: string;
    }>
  >(prompt, true); // useSearch = true

  return raw.map((item) => {
    const id = crypto
      .createHash('md5')
      .update(`${item.sourceUrl || ''}:${item.name}`)
      .digest('hex')
      .slice(0, 12);
    return {
      id,
      name: item.name || 'unnamed',
      description: item.description || '',
      tags: Array.isArray(item.tags) ? item.tags : [],
      sourceUrl: item.sourceUrl || '',
      sourceType: (['github', 'community', 'blog', 'other'].includes(
        item.sourceType
      )
        ? item.sourceType
        : 'other') as DiscoveredSkill['sourceType'],
      author: item.author || 'unknown',
      popularity: item.popularity,
      previewContent: item.previewContent || '',
      type: (item.type === 'command' ? 'command' : 'skill') as
        | 'skill'
        | 'command',
      discoveredAt: new Date().toISOString(),
    };
  });
}

/**
 * Rank discovered skills by relevance to the user's profile.
 */
export async function rankRecommendations(
  discovered: DiscoveredSkill[],
  profile: UserSkillProfile
): Promise<Recommendation[]> {
  if (discovered.length === 0) return [];

  const topTags = Object.entries(profile.tagFrequency)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([tag]) => tag)
    .join(', ');

  const prompt = `You are ranking Claude Code skills for a specific user based on relevance.

USER PROFILE:
- Workflow categories: ${profile.inferredCategories.join(', ')}
- Top tags: ${topTags}
- Current skills: ${profile.skillNames.slice(0, 15).join(', ')}

DISCOVERED SKILLS TO RANK:
${discovered.map((s, i) => `${i}. "${s.name}" - ${s.description} [tags: ${s.tags.join(', ')}]`).join('\n')}

For each skill, provide:
- index: number (matching the index above)
- relevanceScore: number (0-100, how useful for this user)
- reason: string (1-2 sentences explaining why, personalized to the user's workflow)
- matchedContext: string[] (which user tags/skills/categories this relates to)

Sort by relevanceScore descending. Respond with ONLY a JSON array.`;

  const rankings = await askClaudeJSON<
    Array<{
      index: number;
      relevanceScore: number;
      reason: string;
      matchedContext: string[];
    }>
  >(prompt);

  return rankings
    .filter((r) => r.index >= 0 && r.index < discovered.length)
    .map((r) => ({
      skillId: discovered[r.index].id,
      skill: discovered[r.index],
      reason: r.reason || '',
      relevanceScore: Math.min(100, Math.max(0, r.relevanceScore)),
      matchedContext: Array.isArray(r.matchedContext) ? r.matchedContext : [],
      status: 'new' as const,
      recommendedAt: new Date().toISOString(),
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore);
}

/**
 * Fetch skill content from a URL for installation.
 * Tries to get raw content from GitHub URLs.
 */
export async function fetchSkillContent(url: string): Promise<string> {
  // Convert GitHub blob URLs to raw URLs
  let fetchUrl = url;
  if (fetchUrl.includes('github.com') && fetchUrl.includes('/blob/')) {
    fetchUrl = fetchUrl
      .replace('github.com', 'raw.githubusercontent.com')
      .replace('/blob/', '/');
  }

  const res = await fetch(fetchUrl, {
    headers: { Accept: 'text/plain, text/markdown, */*' },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch from ${fetchUrl}: ${res.status} ${res.statusText}`);
  }

  return res.text();
}
