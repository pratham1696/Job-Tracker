import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Job, FilterState, JobStatus, JobPriority } from '../lib/types';
import { sortJobs } from '../lib/utils';
import type { ColumnSortPrefs } from '../lib/types';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  statuses: [],
  priority: 'all',
  resumeUsed: '',
};

export function useSearch(
  jobs: Job[],
  columnSortPrefs: ColumnSortPrefs,
  followUpOnlyFilter: boolean
) {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search.trim().toLowerCase());
    }, 200);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search.trim()) count++;
    if (filters.statuses.length > 0) count++;
    if (filters.priority !== 'all') count++;
    if (filters.resumeUsed) count++;
    if (followUpOnlyFilter) count++;
    return count;
  }, [filters, followUpOnlyFilter]);

  const hasActiveFilters = activeFilterCount > 0;

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (followUpOnlyFilter) {
        if (!job.nextFollowUpDate) return false;
        const due = new Date(job.nextFollowUpDate);
        due.setHours(0, 0, 0, 0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (due > today) return false;
        if (job.status === 'offer' || job.status === 'rejected') return false;
      }

      if (debouncedSearch) {
        const haystack = `${job.company} ${job.role}`.toLowerCase();
        if (!haystack.includes(debouncedSearch)) return false;
      }

      if (filters.statuses.length > 0 && !filters.statuses.includes(job.status)) {
        return false;
      }

      if (filters.priority !== 'all' && job.priority !== filters.priority) {
        return false;
      }

      if (filters.resumeUsed && job.resumeUsed !== filters.resumeUsed) {
        return false;
      }

      return true;
    });
  }, [jobs, debouncedSearch, filters, followUpOnlyFilter]);

  const getJobsForColumn = useCallback(
    (status: JobStatus) => {
      const columnJobs = filteredJobs.filter((j) => j.status === status);
      const sortMode = columnSortPrefs[status] ?? 'dateAddedDesc';
      return sortJobs(columnJobs, sortMode);
    },
    [filteredJobs, columnSortPrefs]
  );

  const getJobsForSwimlane = useCallback(
    (status: JobStatus, priority: JobPriority) => {
      const laneJobs = filteredJobs.filter(
        (j) => j.status === status && (j.priority ?? 'low') === priority
      );
      const sortMode = columnSortPrefs[status] ?? 'dateAddedDesc';
      return sortJobs(laneJobs, sortMode);
    },
    [filteredJobs, columnSortPrefs]
  );

  const setSearch = useCallback((search: string) => {
    setFilters((prev) => ({ ...prev, search }));
  }, []);

  const toggleStatusFilter = useCallback((status: JobStatus) => {
    setFilters((prev) => {
      const exists = prev.statuses.includes(status);
      return {
        ...prev,
        statuses: exists
          ? prev.statuses.filter((s) => s !== status)
          : [...prev.statuses, status],
      };
    });
  }, []);

  const setPriorityFilter = useCallback((priority: JobPriority | 'all') => {
    setFilters((prev) => ({ ...prev, priority }));
  }, []);

  const setResumeFilter = useCallback((resumeUsed: string) => {
    setFilters((prev) => ({ ...prev, resumeUsed }));
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const resumeOptions = useMemo(() => {
    const names = new Set<string>();
    jobs.forEach((j) => {
      if (j.resumeUsed?.trim()) names.add(j.resumeUsed.trim());
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [jobs]);

  return {
    filters,
    debouncedSearch,
    filteredJobs,
    activeFilterCount,
    hasActiveFilters,
    getJobsForColumn,
    getJobsForSwimlane,
    setSearch,
    toggleStatusFilter,
    setPriorityFilter,
    setResumeFilter,
    clearAllFilters,
    resumeOptions,
  };
}
