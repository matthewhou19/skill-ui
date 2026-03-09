export interface SkillFrontmatter {
  name?: string;
  description: string;
  version?: string;
  trust?: string;
  triggers?: string[];
  tags?: string[];
  invocable?: boolean;
  'allowed-tools'?: string;
  model?: string;
  color?: string;
  command?: string;
  [key: string]: unknown;
}

export interface SkillListItem {
  id: string;
  name: string;
  type: 'skill' | 'command';
  source: string;
  sourceType: 'global' | 'project' | 'plugin';
  description: string;
  tags: string[];
  filePath: string;
  lastModified: string;
}

export interface SkillDetail extends SkillListItem {
  frontmatter: SkillFrontmatter;
  body: string;
  rawContent: string;
}

export interface ProjectInfo {
  id: string;
  name: string;
  description: string;
}

export interface CreateSkillRequest {
  name: string;
  type: 'skill' | 'command';
  source?: string;
  frontmatter: SkillFrontmatter;
  body: string;
}

export interface UpdateSkillRequest {
  frontmatter: SkillFrontmatter;
  body: string;
}

export interface MergeRequest {
  sourceId: string;
  targetId: string;
  strategy: 'append' | 'interleave' | 'replace';
  newName: string;
}

export interface MergePreview {
  frontmatter: SkillFrontmatter;
  body: string;
  conflicts: string[];
}
