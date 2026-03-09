import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export interface Project {
  id: string;
  name: string;
  description: string;
}

export interface ProjectStore {
  projects: Project[];
  assignments: Record<string, string>; // skill id -> project id
}

const STORE_PATH = path.join(os.homedir(), '.claude', 'skill-projects.json');

const DEFAULT_STORE: ProjectStore = {
  projects: [
    {
      id: 'global',
      name: 'Global',
      description: 'Shared skills across all projects',
    },
    {
      id: 'archive',
      name: 'Archive',
      description: 'Archived skills',
    },
  ],
  assignments: {},
};

export async function loadStore(): Promise<ProjectStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    const data = JSON.parse(raw) as ProjectStore;
    // Ensure built-in projects always exist
    if (!data.projects.some((p) => p.id === 'global')) {
      data.projects.unshift(DEFAULT_STORE.projects[0]);
    }
    if (!data.projects.some((p) => p.id === 'archive')) {
      data.projects.push(DEFAULT_STORE.projects[1]);
    }
    return data;
  } catch {
    // File doesn't exist yet — create with defaults
    await saveStore(DEFAULT_STORE);
    return { ...DEFAULT_STORE };
  }
}

export async function saveStore(store: ProjectStore): Promise<void> {
  const dir = path.dirname(STORE_PATH);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

export async function getProjects(): Promise<Project[]> {
  const store = await loadStore();
  return store.projects;
}

export async function createProject(
  id: string,
  name: string,
  description: string
): Promise<Project> {
  const store = await loadStore();
  if (store.projects.some((p) => p.id === id)) {
    throw new Error(`Project "${id}" already exists`);
  }
  const project: Project = { id, name, description };
  store.projects.push(project);
  await saveStore(store);
  return project;
}

export async function updateProject(
  id: string,
  updates: { name?: string; description?: string }
): Promise<Project> {
  const store = await loadStore();
  const project = store.projects.find((p) => p.id === id);
  if (!project) throw new Error(`Project "${id}" not found`);
  if (updates.name !== undefined) project.name = updates.name;
  if (updates.description !== undefined) project.description = updates.description;
  await saveStore(store);
  return project;
}

export async function deleteProject(id: string): Promise<void> {
  if (id === 'global' || id === 'archive') throw new Error(`Cannot delete the ${id} project`);
  const store = await loadStore();
  store.projects = store.projects.filter((p) => p.id !== id);
  // Unassign all skills from this project
  for (const [skillId, projId] of Object.entries(store.assignments)) {
    if (projId === id) delete store.assignments[skillId];
  }
  await saveStore(store);
}

export async function assignSkill(
  skillId: string,
  projectId: string
): Promise<void> {
  const store = await loadStore();
  if (!store.projects.some((p) => p.id === projectId)) {
    throw new Error(`Project "${projectId}" not found`);
  }
  store.assignments[skillId] = projectId;
  await saveStore(store);
}

export async function unassignSkill(skillId: string): Promise<void> {
  const store = await loadStore();
  delete store.assignments[skillId];
  await saveStore(store);
}

export async function bulkAssign(
  skillIds: string[],
  projectId: string
): Promise<void> {
  const store = await loadStore();
  if (!store.projects.some((p) => p.id === projectId)) {
    throw new Error(`Project "${projectId}" not found`);
  }
  for (const id of skillIds) {
    store.assignments[id] = projectId;
  }
  await saveStore(store);
}

export async function getAssignments(): Promise<Record<string, string>> {
  const store = await loadStore();
  return store.assignments;
}
