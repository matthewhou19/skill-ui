import { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import type { SkillListItem, SkillDetail, ProjectInfo } from '../types/skill';

export function useSkills(params?: {
  q?: string;
  type?: string;
  tags?: string;
  sort?: string;
}) {
  const [skills, setSkills] = useState<SkillListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listSkills(params);
      setSkills(data);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [params?.q, params?.type, params?.tags, params?.sort]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { skills, loading, error, refresh };
}

export function useSkillDetail(id: string | null) {
  const [skill, setSkill] = useState<SkillDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!id) {
      setSkill(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api.getSkill(id);
      setSkill(data);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { skill, loading, error, refresh };
}

export function useProjects() {
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listProjects();
      setProjects(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { projects, loading, refresh };
}
