import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../lib/api';
import type { Recommendation, DiscoveryJob, DiscoveryStatus } from '../types/discovery';

export function useDiscovery(filter?: 'new' | 'saved' | 'dismissed') {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<DiscoveryStatus | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const s = await api.getDiscoveryStatus();
      setStatus(s);
    } catch {
      /* ignore */
    }
  }, []);

  const refreshRecommendations = useCallback(async () => {
    setLoading(true);
    try {
      const recs = await api.getRecommendations(filter);
      setRecommendations(recs);
    } catch {
      /* ignore */
    }
    setLoading(false);
  }, [filter]);

  const refresh = useCallback(async () => {
    await Promise.all([refreshStatus(), refreshRecommendations()]);
  }, [refreshStatus, refreshRecommendations]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { recommendations, status, loading, refresh };
}

/** Poll a running job until completion */
export function useJobPoller(jobId: string | null) {
  const [job, setJob] = useState<DiscoveryJob | null>(null);
  const intervalRef = useRef<number>(undefined);

  useEffect(() => {
    if (!jobId) {
      setJob(null);
      return;
    }

    const poll = async () => {
      try {
        const j = await api.getJobStatus(jobId);
        setJob(j);
        if (j.status === 'completed' || j.status === 'failed') {
          clearInterval(intervalRef.current);
        }
      } catch {
        /* ignore */
      }
    };

    poll();
    intervalRef.current = window.setInterval(poll, 3000);

    return () => clearInterval(intervalRef.current);
  }, [jobId]);

  return job;
}
