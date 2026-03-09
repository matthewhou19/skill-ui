import type { SkillFrontmatter, MergePreview } from '../types/skill.js';
import { getSkillDetail } from './skill-scanner.js';

function mergeArrays<T>(a: T[] | undefined, b: T[] | undefined): T[] {
  const set = new Set([...(a || []), ...(b || [])]);
  return [...set];
}

function mergeFrontmatter(
  source: SkillFrontmatter,
  target: SkillFrontmatter,
  newName: string
): { merged: SkillFrontmatter; conflicts: string[] } {
  const conflicts: string[] = [];
  const merged: SkillFrontmatter = {
    name: newName,
    description: source.description,
  };

  // Merge description: combine if different
  if (source.description !== target.description) {
    merged.description = `${source.description}\n\n${target.description}`;
    conflicts.push('description: combined from both skills');
  }

  // Merge arrays (union)
  merged.tags = mergeArrays(source.tags, target.tags);
  merged.triggers = mergeArrays(source.triggers, target.triggers);

  // Scalar fields: prefer source, note conflicts
  const scalarFields = [
    'version',
    'trust',
    'invocable',
    'allowed-tools',
    'model',
    'color',
  ] as const;
  for (const field of scalarFields) {
    const sVal = source[field];
    const tVal = target[field];
    if (sVal !== undefined && tVal !== undefined && sVal !== tVal) {
      conflicts.push(
        `${field}: source="${String(sVal)}" vs target="${String(tVal)}" (using source)`
      );
    }
    if (sVal !== undefined) {
      (merged as Record<string, unknown>)[field] = sVal;
    } else if (tVal !== undefined) {
      (merged as Record<string, unknown>)[field] = tVal;
    }
  }

  return { merged, conflicts };
}

function mergeBodyAppend(sourceBody: string, targetBody: string): string {
  return `${sourceBody}\n\n---\n\n${targetBody}`;
}

function mergeBodyInterleave(
  sourceBody: string,
  targetBody: string
): string {
  // Split by top-level headings (##) and interleave
  const splitByHeadings = (text: string) => {
    const sections: { heading: string; content: string }[] = [];
    const lines = text.split('\n');
    let currentHeading = '';
    let currentContent: string[] = [];

    for (const line of lines) {
      if (line.startsWith('## ')) {
        if (currentHeading || currentContent.length > 0) {
          sections.push({
            heading: currentHeading,
            content: currentContent.join('\n'),
          });
        }
        currentHeading = line;
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }
    if (currentHeading || currentContent.length > 0) {
      sections.push({
        heading: currentHeading,
        content: currentContent.join('\n'),
      });
    }
    return sections;
  };

  const sourceSections = splitByHeadings(sourceBody);
  const targetSections = splitByHeadings(targetBody);

  // Group by heading, merge content under same headings
  const headingMap = new Map<string, string[]>();
  for (const s of [...sourceSections, ...targetSections]) {
    const key = s.heading || '__intro__';
    if (!headingMap.has(key)) headingMap.set(key, []);
    headingMap.get(key)!.push(s.content.trim());
  }

  const parts: string[] = [];
  for (const [heading, contents] of headingMap) {
    if (heading !== '__intro__') parts.push(heading);
    parts.push(contents.join('\n\n'));
  }

  return parts.join('\n\n').trim();
}

export async function previewMerge(
  sourceId: string,
  targetId: string,
  strategy: 'append' | 'interleave' | 'replace',
  newName: string
): Promise<MergePreview> {
  const source = await getSkillDetail(sourceId);
  const target = await getSkillDetail(targetId);

  if (!source) throw new Error(`Source skill not found: ${sourceId}`);
  if (!target) throw new Error(`Target skill not found: ${targetId}`);

  const { merged, conflicts } = mergeFrontmatter(
    source.frontmatter,
    target.frontmatter,
    newName
  );

  let body: string;
  switch (strategy) {
    case 'append':
      body = mergeBodyAppend(source.body, target.body);
      break;
    case 'interleave':
      body = mergeBodyInterleave(source.body, target.body);
      break;
    case 'replace':
      body = source.body;
      break;
  }

  return { frontmatter: merged, body, conflicts };
}
