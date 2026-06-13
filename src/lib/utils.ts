import {
  format,
  formatDistanceToNow,
  isToday,
  isPast,
  parseISO,
  startOfWeek,
  startOfMonth,
  isAfter,
  differenceInDays,
} from 'date-fns';
import type { Job, JobStatus, ExportPayload, ActivityEntry, ColumnSortMode } from './types';
import { PRIORITY_WEIGHT } from './constants';

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function formatDaysSinceApplied(dateApplied: string): string {
  const date = parseISO(dateApplied);
  if (isToday(date)) return 'Today';
  return formatDistanceToNow(date, { addSuffix: true });
}

export function formatActivityTimestamp(timestamp: number): string {
  return format(new Date(timestamp), 'MMM d, yyyy h:mm a');
}

export function isFollowUpDue(nextFollowUpDate?: string): boolean {
  if (!nextFollowUpDate) return false;
  const date = parseISO(nextFollowUpDate);
  return isToday(date) || (isPast(date) && !isToday(date));
}

export function isFollowUpDueTodayOrPast(nextFollowUpDate?: string): boolean {
  if (!nextFollowUpDate) return false;
  const date = parseISO(nextFollowUpDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const followUp = new Date(date);
  followUp.setHours(0, 0, 0, 0);
  return followUp <= today;
}

export function createActivityEntry(
  type: ActivityEntry['type'],
  message: string,
  fromStatus?: JobStatus,
  toStatus?: JobStatus
): ActivityEntry {
  return {
    id: crypto.randomUUID(),
    type,
    fromStatus,
    toStatus,
    message,
    timestamp: Date.now(),
  };
}

export function createNewJob(
  data: Omit<Job, 'id' | 'createdAt' | 'updatedAt' | 'activityLog' | 'columnOrder'>,
  columnOrder = 0
): Job {
  const now = Date.now();
  return {
    ...data,
    id: crypto.randomUUID(),
    columnOrder,
    activityLog: [
      createActivityEntry('created', `Created in ${data.status}`, undefined, data.status),
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export function duplicateJob(job: Job, columnOrder: number): Job {
  const now = Date.now();
  return {
    ...job,
    id: crypto.randomUUID(),
    company: job.company,
    role: `${job.role} (copy)`,
    columnOrder,
    activityLog: [
      createActivityEntry('duplicated', `Duplicated from ${job.company}`, undefined, job.status),
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export function buildExportPayload(jobs: Job[]): ExportPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    jobs,
  };
}

export function downloadJSON(data: ExportPayload): void {
  const dateStr = format(new Date(), 'yyyy-MM-dd');
  const filename = `job-tracker-export-${dateStr}.json`;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function isValidJobStatus(value: unknown): value is JobStatus {
  return (
    value === 'wishlist' ||
    value === 'applied' ||
    value === 'followup' ||
    value === 'interview' ||
    value === 'offer' ||
    value === 'rejected'
  );
}

function isValidJob(obj: unknown): obj is Job {
  if (!obj || typeof obj !== 'object') return false;
  const job = obj as Record<string, unknown>;
  return (
    typeof job.id === 'string' &&
    typeof job.company === 'string' &&
    typeof job.role === 'string' &&
    typeof job.dateApplied === 'string' &&
    isValidJobStatus(job.status) &&
    typeof job.createdAt === 'number' &&
    typeof job.updatedAt === 'number' &&
    Array.isArray(job.activityLog)
  );
}

export function parseImportFile(content: string): Job[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('Invalid JSON file');
  }

  let jobs: unknown[];
  if (Array.isArray(parsed)) {
    jobs = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    'jobs' in parsed &&
    Array.isArray((parsed as ExportPayload).jobs)
  ) {
    jobs = (parsed as ExportPayload).jobs;
  } else {
    throw new Error('Unrecognized export format');
  }

  const validJobs = jobs.filter(isValidJob);
  if (validJobs.length === 0) {
    throw new Error('No valid job records found');
  }

  return validJobs.map((job, index) => ({
    ...job,
    columnOrder: job.columnOrder ?? index,
    activityLog: job.activityLog ?? [],
    coverLetter: job.coverLetter ?? '',
  }));
}

export function getUniqueResumeNames(jobs: Job[]): string[] {
  const names = new Set<string>();
  jobs.forEach((job) => {
    if (job.resumeUsed?.trim()) {
      names.add(job.resumeUsed.trim());
    }
  });
  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

export function hasDuplicateCompany(jobs: Job[], company: string, excludeId?: string): boolean {
  const normalized = company.trim().toLowerCase();
  if (!normalized) return false;
  return jobs.some(
    (job) =>
      job.id !== excludeId &&
      job.status !== 'rejected' &&
      job.company.trim().toLowerCase() === normalized
  );
}

export function getJobsDueForFollowUp(jobs: Job[]): Job[] {
  return jobs.filter(
    (job) =>
      job.nextFollowUpDate &&
      isFollowUpDueTodayOrPast(job.nextFollowUpDate) &&
      job.status !== 'offer' &&
      job.status !== 'rejected'
  );
}

export function sortJobs(jobs: Job[], mode: ColumnSortMode): Job[] {
  const sorted = [...jobs];
  switch (mode) {
    case 'dateAddedDesc':
      return sorted.sort((a, b) => b.createdAt - a.createdAt);
    case 'dateAddedAsc':
      return sorted.sort((a, b) => a.createdAt - b.createdAt);
    case 'companyAsc':
      return sorted.sort((a, b) => a.company.localeCompare(b.company));
    case 'priorityDesc':
      return sorted.sort(
        (a, b) =>
          PRIORITY_WEIGHT[b.priority ?? 'low'] - PRIORITY_WEIGHT[a.priority ?? 'low']
      );
    default:
      return sorted;
  }
}

export function countWord(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function computeStats(jobs: Job[]) {
  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const monthStart = startOfMonth(now);

  const total = jobs.length;
  const thisWeek = jobs.filter((j) => isAfter(new Date(j.dateApplied), weekStart)).length;
  const thisMonth = jobs.filter((j) => isAfter(new Date(j.dateApplied), monthStart)).length;

  const appliedPool = jobs.filter((j) =>
    ['applied', 'followup', 'interview', 'offer'].includes(j.status)
  ).length;
  const interviewOrOffer = jobs.filter((j) =>
    ['interview', 'offer'].includes(j.status)
  ).length;
  const interviewConversion =
    appliedPool > 0 ? Math.round((interviewOrOffer / appliedPool) * 100) : 0;

  const offers = jobs.filter((j) => j.status === 'offer').length;
  const appliedCount = jobs.filter((j) => j.status !== 'wishlist').length;
  const offerRate = appliedCount > 0 ? Math.round((offers / appliedCount) * 100) : 0;

  const interviewJobs = jobs.filter((j) =>
    ['interview', 'offer'].includes(j.status)
  );
  let avgDaysToInterview = 0;
  if (interviewJobs.length > 0) {
    const totalDays = interviewJobs.reduce((sum, job) => {
      const statusChange = job.activityLog.find(
        (entry) => entry.toStatus === 'interview'
      );
      const interviewDate = statusChange
        ? new Date(statusChange.timestamp)
        : new Date(job.updatedAt);
      return sum + differenceInDays(interviewDate, parseISO(job.dateApplied));
    }, 0);
    avgDaysToInterview = Math.round(totalDays / interviewJobs.length);
  }

  const scoredJobs = jobs.filter((j) => j.applicationScore && j.applicationScore > 0);
  const avgScore =
    scoredJobs.length > 0
      ? scoredJobs.reduce((sum, j) => sum + (j.applicationScore ?? 0), 0) / scoredJobs.length
      : 0;

  const statusCounts: Record<JobStatus, number> = {
    wishlist: 0,
    applied: 0,
    followup: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
  };
  jobs.forEach((j) => {
    statusCounts[j.status]++;
  });

  return {
    total,
    thisWeek,
    thisMonth,
    interviewConversion,
    offerRate,
    avgDaysToInterview,
    avgScore,
    statusCounts,
  };
}

export function getNextColumnOrder(jobs: Job[], status: JobStatus): number {
  const inColumn = jobs.filter((j) => j.status === status);
  if (inColumn.length === 0) return 0;
  return Math.max(...inColumn.map((j) => j.columnOrder)) + 1;
}

export function reorderColumn(
  jobs: Job[],
  status: JobStatus,
  activeId: string,
  overId: string
): Job[] {
  const columnJobs = jobs
    .filter((j) => j.status === status)
    .sort((a, b) => a.columnOrder - b.columnOrder);

  const oldIndex = columnJobs.findIndex((j) => j.id === activeId);
  const newIndex = columnJobs.findIndex((j) => j.id === overId);
  if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return jobs;

  const reordered = [...columnJobs];
  const [moved] = reordered.splice(oldIndex, 1);
  reordered.splice(newIndex, 0, moved);

  const orderMap = new Map(reordered.map((j, i) => [j.id, i]));
  return jobs.map((job) =>
    job.status === status && orderMap.has(job.id)
      ? { ...job, columnOrder: orderMap.get(job.id)!, updatedAt: Date.now() }
      : job
  );
}

export function moveJobToStatus(
  jobs: Job[],
  jobId: string,
  newStatus: JobStatus
): { jobs: Job[]; updatedJob: Job | null } {
  const job = jobs.find((j) => j.id === jobId);
  if (!job || job.status === newStatus) return { jobs, updatedJob: null };

  const newOrder = getNextColumnOrder(jobs, newStatus);
  const activity = createActivityEntry(
    'status_change',
    `Moved to ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`,
    job.status,
    newStatus
  );

  const updatedJob: Job = {
    ...job,
    status: newStatus,
    columnOrder: newOrder,
    activityLog: [...job.activityLog, activity],
    updatedAt: Date.now(),
  };

  return {
    jobs: jobs.map((j) => (j.id === jobId ? updatedJob : j)),
    updatedJob,
  };
}
