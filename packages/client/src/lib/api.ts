import type {
  SkillListItem,
  SkillDetail,
  CreateSkillRequest,
  UpdateSkillRequest,
  MergeRequest,
  MergePreview,
  ProjectInfo,
} from '../types/skill';
import type {
  Recommendation,
  DiscoveryJob,
  DiscoveryStatus,
  DiscoveryResponse,
} from '../types/discovery';

const API_BASE = '/api';

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  // List all skills
  listSkills(params?: {
    q?: string;
    type?: string;
    tags?: string;
    sort?: string;
  }): Promise<SkillListItem[]> {
    const searchParams = new URLSearchParams();
    if (params?.q) searchParams.set('q', params.q);
    if (params?.type) searchParams.set('type', params.type);
    if (params?.tags) searchParams.set('tags', params.tags);
    if (params?.sort) searchParams.set('sort', params.sort);
    const qs = searchParams.toString();
    return request(`/skills${qs ? `?${qs}` : ''}`);
  },

  // Get skill detail
  getSkill(id: string): Promise<SkillDetail> {
    return request(`/skills/${id}`);
  },

  // Create a new skill
  createSkill(data: CreateSkillRequest): Promise<{ id: string }> {
    return request('/skills', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Update a skill
  updateSkill(id: string, data: UpdateSkillRequest): Promise<void> {
    return request(`/skills/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Delete a skill
  deleteSkill(id: string): Promise<void> {
    return request(`/skills/${id}`, { method: 'DELETE' });
  },

  // Preview merge
  previewMerge(data: MergeRequest): Promise<MergePreview> {
    return request('/skills/merge', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Execute merge
  executeMerge(
    data: MergeRequest
  ): Promise<{ id: string; preview: MergePreview }> {
    return request('/skills/merge?execute=true', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Projects
  listProjects(): Promise<ProjectInfo[]> {
    return request('/projects');
  },

  createProject(data: {
    id: string;
    name: string;
    description: string;
  }): Promise<ProjectInfo> {
    return request('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deleteProject(id: string): Promise<void> {
    return request(`/projects/${id}`, { method: 'DELETE' });
  },

  assignSkill(skillId: string, projectId: string): Promise<void> {
    return request(`/projects/${projectId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ skillId }),
    });
  },

  bulkAssign(skillIds: string[], projectId: string): Promise<void> {
    return request(`/projects/${projectId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ skillIds }),
    });
  },

  unassignSkill(skillId: string): Promise<void> {
    return request('/projects/unassign', {
      method: 'POST',
      body: JSON.stringify({ skillId }),
    });
  },

  // Discovery
  getDiscoveryStatus(): Promise<DiscoveryStatus> {
    return request('/discovery/status');
  },

  getRecommendations(filter?: string): Promise<Recommendation[]> {
    const qs = filter ? `?filter=${filter}` : '';
    return request(`/discovery/recommendations${qs}`);
  },

  runDiscovery(query?: string): Promise<DiscoveryResponse> {
    return request('/discovery/run', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  },

  getJobStatus(jobId: string): Promise<DiscoveryJob> {
    return request(`/discovery/jobs/${jobId}`);
  },

  updateRecommendation(
    skillId: string,
    action: 'save' | 'dismiss' | 'install'
  ): Promise<{ success: boolean; installedSkillId?: string }> {
    return request(`/discovery/recommendations/${skillId}`, {
      method: 'PUT',
      body: JSON.stringify({ action }),
    });
  },
};
