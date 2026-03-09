import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import type {
  DiscoveryStore,
  DiscoveryJob,
  Recommendation,
} from '../types/discovery.js';

const STORE_PATH = path.join(os.homedir(), '.claude', 'skill-discoveries.json');
const STALENESS_HOURS = 24;

const DEFAULT_STORE: DiscoveryStore = {
  discovered: {},
  recommendations: [],
  userProfile: null,
  jobs: [],
  lastUpdated: new Date().toISOString(),
};

export async function loadDiscoveryStore(): Promise<DiscoveryStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    return JSON.parse(raw) as DiscoveryStore;
  } catch {
    return { ...DEFAULT_STORE, lastUpdated: new Date().toISOString() };
  }
}

export async function saveDiscoveryStore(store: DiscoveryStore): Promise<void> {
  const dir = path.dirname(STORE_PATH);
  await fs.mkdir(dir, { recursive: true });
  store.lastUpdated = new Date().toISOString();
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

export function isStale(store: DiscoveryStore): boolean {
  const lastUpdate = new Date(store.lastUpdated).getTime();
  return Date.now() - lastUpdate > STALENESS_HOURS * 60 * 60 * 1000;
}

export async function getRecommendations(
  filter?: 'new' | 'saved' | 'dismissed'
): Promise<Recommendation[]> {
  const store = await loadDiscoveryStore();
  if (filter) {
    return store.recommendations.filter((r) => r.status === filter);
  }
  return store.recommendations;
}

export async function updateRecommendationStatus(
  skillId: string,
  status: Recommendation['status']
): Promise<void> {
  const store = await loadDiscoveryStore();
  const rec = store.recommendations.find((r) => r.skillId === skillId);
  if (!rec) throw new Error(`Recommendation not found: ${skillId}`);
  rec.status = status;
  await saveDiscoveryStore(store);
}

export async function addJob(job: DiscoveryJob): Promise<void> {
  const store = await loadDiscoveryStore();
  store.jobs.push(job);
  if (store.jobs.length > 20) {
    store.jobs = store.jobs.slice(-20);
  }
  await saveDiscoveryStore(store);
}

export async function updateJob(
  jobId: string,
  updates: Partial<DiscoveryJob>
): Promise<void> {
  const store = await loadDiscoveryStore();
  const job = store.jobs.find((j) => j.id === jobId);
  if (job) {
    Object.assign(job, updates);
    await saveDiscoveryStore(store);
  }
}

export async function getLatestJob(): Promise<DiscoveryJob | null> {
  const store = await loadDiscoveryStore();
  return store.jobs.length > 0 ? store.jobs[store.jobs.length - 1] : null;
}

export async function hasRunningJob(): Promise<boolean> {
  const store = await loadDiscoveryStore();
  return store.jobs.some((j) => j.status === 'running');
}
