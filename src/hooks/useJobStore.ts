import { useCallback, useEffect, useState, useRef } from 'react';
import type { Job, ImportMode } from '../lib/types';
import {
  getAllJobs,
  putJob,
  deleteJobFromDB,
  putAllJobs,
  clearAllJobs,
} from '../lib/db';
import { createNewJob, getNextColumnOrder } from '../lib/utils';

interface UseJobStoreReturn {
  jobs: Job[];
  loading: boolean;
  addJob: (job: Omit<Job, 'id' | 'createdAt' | 'updatedAt' | 'activityLog' | 'columnOrder'>) => Promise<void>;
  updateJob: (id: string, patch: Partial<Job>) => Promise<void>;
  deleteJob: (id: string) => Promise<void>;
  importJobs: (jobs: Job[], mode: ImportMode) => Promise<void>;
  setJobsOptimistic: (jobs: Job[]) => void;
  refreshJobs: () => Promise<void>;
}

export function useJobStore(): UseJobStoreReturn {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;

  const refreshJobs = useCallback(async () => {
    const all = await getAllJobs();
    setJobs(all);
  }, []);

  useEffect(() => {
    let mounted = true;
    getAllJobs()
      .then((all) => {
        if (mounted) {
          setJobs(all);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setJobsOptimistic = useCallback((next: Job[]) => {
    setJobs(next);
  }, []);

  const persistJob = useCallback(async (job: Job) => {
    await putJob(job);
  }, []);

  const addJob = useCallback(
    async (
      data: Omit<Job, 'id' | 'createdAt' | 'updatedAt' | 'activityLog' | 'columnOrder'>
    ) => {
      const columnOrder = getNextColumnOrder(jobsRef.current, data.status);
      const job = createNewJob(data, columnOrder);
      setJobs((prev) => [...prev, job]);
      await persistJob(job);
    },
    [persistJob]
  );

  const updateJob = useCallback(
    async (id: string, patch: Partial<Job>) => {
      const existing = jobsRef.current.find((j) => j.id === id);
      if (!existing) return;
      const updated: Job = { ...existing, ...patch, updatedAt: Date.now() };
      setJobs((prev) => prev.map((j) => (j.id === id ? updated : j)));
      await persistJob(updated);
    },
    [persistJob]
  );

  const deleteJob = useCallback(async (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    await deleteJobFromDB(id);
  }, []);

  const importJobs = useCallback(async (incoming: Job[], mode: ImportMode) => {
    if (mode === 'replace') {
      await clearAllJobs();
      await putAllJobs(incoming);
      setJobs(incoming);
    } else {
      const existingIds = new Set(jobsRef.current.map((j) => j.id));
      const merged = [...jobsRef.current];
      incoming.forEach((job) => {
        if (existingIds.has(job.id)) {
          const idx = merged.findIndex((j) => j.id === job.id);
          merged[idx] = job;
        } else {
          merged.push(job);
        }
      });
      await putAllJobs(merged);
      setJobs(merged);
    }
  }, []);

  return {
    jobs,
    loading,
    addJob,
    updateJob,
    deleteJob,
    importJobs,
    setJobsOptimistic,
    refreshJobs,
  };
}
