import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import type { SkillListItem, SkillDetail } from '../types/skill.js';
import { parseFrontmatter } from './frontmatter.js';
import { getAssignments } from './project-store.js';

function getClaudeDir(): string {
  return path.join(os.homedir(), '.claude');
}

function getSkillsDir(): string {
  return path.join(getClaudeDir(), 'skills');
}

function getCommandsDir(): string {
  return path.join(getClaudeDir(), 'commands');
}

type IdType = 'skill' | 'command' | 'archived-skill' | 'archived-command';

function toId(type: IdType, name: string): string {
  return `${type}:${encodeURIComponent(name)}`;
}

function fromId(id: string): { type: IdType; name: string } {
  const colonIndex = id.indexOf(':');
  const type = id.substring(0, colonIndex);
  const encoded = id.substring(colonIndex + 1);
  return {
    type: type as IdType,
    name: decodeURIComponent(encoded),
  };
}

async function dirExists(dirPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(dirPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

/**
 * Find the skill markdown file inside a skill directory.
 * Handles SKILL.md, skill.md, and any .md file as fallback.
 */
async function findSkillFile(dirPath: string): Promise<string | null> {
  for (const candidate of ['SKILL.md', 'skill.md']) {
    const fullPath = path.join(dirPath, candidate);
    if (await fileExists(fullPath)) return fullPath;
  }
  // Fallback: first .md file
  try {
    const entries = await fs.readdir(dirPath);
    const md = entries.find((e) => e.endsWith('.md'));
    if (md) return path.join(dirPath, md);
  } catch {
    // ignore
  }
  return null;
}

async function scanSkillEntry(
  entryPath: string,
  entryName: string,
  type: 'skill' | 'command'
): Promise<SkillListItem | null> {
  try {
    let filePath: string;
    const stat = await fs.stat(entryPath);

    if (stat.isDirectory()) {
      const found = await findSkillFile(entryPath);
      if (!found) return null;
      filePath = found;
    } else if (stat.isFile() && entryName.endsWith('.md')) {
      filePath = entryPath;
    } else {
      return null;
    }

    const content = await fs.readFile(filePath, 'utf-8');
    const { frontmatter } = parseFrontmatter(content);
    const name =
      frontmatter.name ||
      frontmatter.command ||
      entryName.replace(/\.md$/, '');

    const fileStat = await fs.stat(filePath);

    return {
      id: toId(type, entryName.replace(/\.md$/, '')),
      name,
      type,
      source: '',       // filled in by scanAllSkills
      sourceType: 'global' as const,
      description: frontmatter.description || '',
      tags: frontmatter.tags || [],
      filePath,
      lastModified: fileStat.mtime.toISOString(),
    };
  } catch {
    return null;
  }
}

export async function scanAllSkills(): Promise<SkillListItem[]> {
  const results: SkillListItem[] = [];

  // Scan skills directory
  const skillsDir = getSkillsDir();
  if (await dirExists(skillsDir)) {
    const entries = await fs.readdir(skillsDir);
    const promises = entries.map((entry) =>
      scanSkillEntry(path.join(skillsDir, entry), entry, 'skill')
    );
    const items = await Promise.all(promises);
    results.push(...items.filter((item): item is SkillListItem => item !== null));
  }

  // Scan commands directory
  const commandsDir = getCommandsDir();
  if (await dirExists(commandsDir)) {
    const entries = await fs.readdir(commandsDir);
    const promises = entries.map((entry) =>
      scanSkillEntry(path.join(commandsDir, entry), entry, 'command')
    );
    const items = await Promise.all(promises);
    results.push(...items.filter((item): item is SkillListItem => item !== null));
  }

  // Scan archived skills
  const archiveSkillsDir = path.join(getArchiveDir(), 'skills');
  if (await dirExists(archiveSkillsDir)) {
    const entries = await fs.readdir(archiveSkillsDir);
    const promises = entries.map((entry) =>
      scanSkillEntry(path.join(archiveSkillsDir, entry), entry, 'skill')
    );
    const items = await Promise.all(promises);
    for (const item of items) {
      if (item) {
        // Re-key from skill:X to archived-skill:X
        const { name: entryName } = fromId(item.id);
        item.id = toId('archived-skill', entryName);
        item.source = 'archive';
        results.push(item);
      }
    }
  }

  // Scan archived commands
  const archiveCommandsDir = path.join(getArchiveDir(), 'commands');
  if (await dirExists(archiveCommandsDir)) {
    const entries = await fs.readdir(archiveCommandsDir);
    const promises = entries.map((entry) =>
      scanSkillEntry(path.join(archiveCommandsDir, entry), entry, 'command')
    );
    const items = await Promise.all(promises);
    for (const item of items) {
      if (item) {
        const { name: entryName } = fromId(item.id);
        item.id = toId('archived-command', entryName);
        item.source = 'archive';
        results.push(item);
      }
    }
  }

  // Overlay project assignments
  const assignments = await getAssignments();
  for (const skill of results) {
    const projectId = assignments[skill.id];
    if (projectId) {
      skill.source = projectId;
      skill.sourceType = 'global';
    }
    // Skills without assignment get empty source (shown as "Unassigned")
  }

  // Sort by source then name
  results.sort((a, b) => {
    if (a.source !== b.source) {
      // Assigned skills first, unassigned last
      if (!a.source) return 1;
      if (!b.source) return -1;
      return a.source.localeCompare(b.source);
    }
    return a.name.localeCompare(b.name);
  });
  return results;
}

export async function getSkillDetail(id: string): Promise<SkillDetail | null> {
  const { type, name } = fromId(id);
  const isArchived = type === 'archived-skill' || type === 'archived-command';
  const baseType = type.replace('archived-', '') as 'skill' | 'command';

  let baseDir: string;
  if (isArchived) {
    baseDir = path.join(getArchiveDir(), baseType === 'skill' ? 'skills' : 'commands');
  } else {
    baseDir = baseType === 'skill' ? getSkillsDir() : getCommandsDir();
  }

  let filePath: string | null = null;

  // Check if it's a directory-based skill
  const dirPath = path.join(baseDir, name);
  if (await dirExists(dirPath)) {
    filePath = await findSkillFile(dirPath);
  }

  // Check if it's a direct .md file
  if (!filePath) {
    const mdPath = path.join(baseDir, `${name}.md`);
    if (await fileExists(mdPath)) {
      filePath = mdPath;
    }
  }

  if (!filePath) return null;

  const rawContent = await fs.readFile(filePath, 'utf-8');
  const { frontmatter, body } = parseFrontmatter(rawContent);
  const stat = await fs.stat(filePath);

  const assignments = await getAssignments();
  const projectId = isArchived ? 'archive' : (assignments[id] || '');

  return {
    id,
    name: frontmatter.name || frontmatter.command || name,
    type: baseType,
    source: projectId,
    sourceType: 'global' as const,
    description: frontmatter.description || '',
    tags: frontmatter.tags || [],
    filePath,
    lastModified: stat.mtime.toISOString(),
    frontmatter,
    body,
    rawContent,
  };
}

export async function createSkill(
  name: string,
  type: 'skill' | 'command',
  content: string
): Promise<string> {
  const baseDir = type === 'skill' ? getSkillsDir() : getCommandsDir();

  // Ensure base directory exists
  await fs.mkdir(baseDir, { recursive: true });

  let filePath: string;
  if (type === 'skill') {
    const skillDir = path.join(baseDir, name);
    await fs.mkdir(skillDir, { recursive: true });
    filePath = path.join(skillDir, 'SKILL.md');
  } else {
    filePath = path.join(baseDir, `${name}.md`);
  }

  await fs.writeFile(filePath, content, 'utf-8');
  return toId(type, name);
}

export async function updateSkill(id: string, content: string): Promise<void> {
  const detail = await getSkillDetail(id);
  if (!detail) throw new Error(`Skill not found: ${id}`);
  await fs.writeFile(detail.filePath, content, 'utf-8');
}

function getArchiveDir(): string {
  return path.join(getClaudeDir(), 'skills-archive');
}

export async function deleteSkill(id: string): Promise<void> {
  const { type, name } = fromId(id);
  const baseDir = type === 'skill' ? getSkillsDir() : getCommandsDir();
  const archiveBase = path.join(getArchiveDir(), type === 'skill' ? 'skills' : 'commands');
  await fs.mkdir(archiveBase, { recursive: true });

  // Check directory-based skill first
  const dirPath = path.join(baseDir, name);
  if (await dirExists(dirPath)) {
    const dest = path.join(archiveBase, name);
    // Avoid overwriting: append timestamp if destination exists
    const finalDest = (await dirExists(dest))
      ? `${dest}_${Date.now()}`
      : dest;
    await fs.rename(dirPath, finalDest);
    return;
  }

  // Check single file
  const filePath = path.join(baseDir, `${name}.md`);
  if (await fileExists(filePath)) {
    const dest = path.join(archiveBase, `${name}.md`);
    const finalDest = (await fileExists(dest))
      ? path.join(archiveBase, `${name}_${Date.now()}.md`)
      : dest;
    await fs.rename(filePath, finalDest);
    return;
  }

  throw new Error(`Skill not found: ${id}`);
}

export { fromId, toId, getSkillsDir, getCommandsDir };
