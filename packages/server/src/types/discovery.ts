import type { SkillFrontmatter } from './skill.js';

/** A skill discovered from the web */
export interface DiscoveredSkill {
  /** Stable ID: hash of sourceUrl + name */
  id: string;
  name: string;
  description: string;
  tags: string[];
  /** Where this was found */
  sourceUrl: string;
  sourceType: 'github' | 'community' | 'blog' | 'other';
  author: string;
  popularity?: number;
  /** Raw markdown content if available */
  previewContent?: string;
  /** Suggested frontmatter parsed from source */
  suggestedFrontmatter?: Partial<SkillFrontmatter>;
  type: 'skill' | 'command';
  discoveredAt: string;
}

/** AI-generated recommendation with reasoning */
export interface Recommendation {
  skillId: string;
  skill: DiscoveredSkill;
  reason: string;
  /** 0-100 relevance score */
  relevanceScore: number;
  /** Which user skills/tags drove this recommendation */
  matchedContext: string[];
  status: 'new' | 'saved' | 'dismissed' | 'installed';
  recommendedAt: string;
}

/** User's skill profile derived from installed skills */
export interface UserSkillProfile {
  tagFrequency: Record<string, number>;
  skillNames: string[];
  skillSummaries: string[];
  inferredCategories: string[];
  builtAt: string;
}

/** Tracks a single discovery run */
export interface DiscoveryJob {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  query?: string;
  startedAt: string;
  completedAt?: string;
  error?: string;
  resultCount?: number;
}

/** Persisted store shape */
export interface DiscoveryStore {
  discovered: Record<string, DiscoveredSkill>;
  recommendations: Recommendation[];
  userProfile: UserSkillProfile | null;
  jobs: DiscoveryJob[];
  lastUpdated: string;
}

/** Request to trigger discovery */
export interface DiscoveryRequest {
  query?: string;
}

/** Response from triggering discovery */
export interface DiscoveryResponse {
  jobId: string;
  status: 'started' | 'already_running';
}

/** Request to update recommendation status */
export interface RecommendationActionRequest {
  action: 'save' | 'dismiss' | 'install';
}
