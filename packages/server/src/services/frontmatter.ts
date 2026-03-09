import matter from 'gray-matter';
import type { SkillFrontmatter } from '../types/skill.js';

export function parseFrontmatter(content: string): {
  frontmatter: SkillFrontmatter;
  body: string;
} {
  const { data, content: body } = matter(content);
  const frontmatter: SkillFrontmatter = {
    description: '',
    ...data,
  };
  // Ensure description is always a string
  if (typeof frontmatter.description !== 'string') {
    frontmatter.description = String(frontmatter.description ?? '');
  }
  // Normalize tags/triggers to arrays
  if (frontmatter.tags && !Array.isArray(frontmatter.tags)) {
    frontmatter.tags = [String(frontmatter.tags)];
  }
  if (frontmatter.triggers && !Array.isArray(frontmatter.triggers)) {
    frontmatter.triggers = [String(frontmatter.triggers)];
  }
  return { frontmatter, body: body.trim() };
}

export function serializeFrontmatter(
  frontmatter: SkillFrontmatter,
  body: string
): string {
  // Remove undefined/null values from frontmatter
  const cleanFrontmatter: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(frontmatter)) {
    if (value !== undefined && value !== null && value !== '') {
      cleanFrontmatter[key] = value;
    }
  }
  return matter.stringify(body.trim() + '\n', cleanFrontmatter);
}
