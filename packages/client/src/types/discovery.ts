export interface DiscoveredSkill {
  id: string;
  name: string;
  description: string;
  tags: string[];
  sourceUrl: string;
  sourceType: 'github' | 'community' | 'blog' | 'other';
  author: string;
  popularity?: number;
  previewContent?: string;
  type: 'skill' | 'command';
  discoveredAt: string;
}

export interface Recommendation {
  skillId: string;
  skill: DiscoveredSkill;
  reason: string;
  relevanceScore: number;
  matchedContext: string[];
  status: 'new' | 'saved' | 'dismissed' | 'installed';
  recommendedAt: string;
}

export interface DiscoveryJob {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  query?: string;
  startedAt: string;
  completedAt?: string;
  error?: string;
  resultCount?: number;
}

export interface DiscoveryStatus {
  lastUpdated: string;
  isStale: boolean;
  totalRecommendations: number;
  newCount: number;
  savedCount: number;
  latestJob: DiscoveryJob | null;
  hasProfile: boolean;
}

export interface DiscoveryResponse {
  jobId: string;
  status: 'started' | 'already_running';
}
