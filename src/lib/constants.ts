import type { JobStatus, JobPriority, ColumnSortMode } from './types';

export const DB_NAME = 'job-tracker-db';
export const DB_VERSION = 1;

export interface ColumnConfig {
  key: JobStatus;
  label: string;
  accentColor: string;
  gradientRibbon: string;
  emptyMessage: string;
}

export const COLUMNS: ColumnConfig[] = [
  {
    key: 'wishlist',
    label: 'Wishlist',
    accentColor: '#8B5CF6',
    gradientRibbon: 'linear-gradient(90deg, #8B5CF6, #6366F1)',
    emptyMessage: 'Save roles you want to pursue',
  },
  {
    key: 'applied',
    label: 'Applied',
    accentColor: '#3B82F6',
    gradientRibbon: 'linear-gradient(90deg, #3B82F6, #6366F1)',
    emptyMessage: 'Track applications you have submitted',
  },
  {
    key: 'followup',
    label: 'Follow-up',
    accentColor: '#F59E0B',
    gradientRibbon: 'linear-gradient(90deg, #F59E0B, #EF4444)',
    emptyMessage: 'Jobs waiting for a response',
  },
  {
    key: 'interview',
    label: 'Interview',
    accentColor: '#14B8A6',
    gradientRibbon: 'linear-gradient(90deg, #14B8A6, #06B6D4)',
    emptyMessage: 'Active interview processes live here',
  },
  {
    key: 'offer',
    label: 'Offer',
    accentColor: '#10B981',
    gradientRibbon: 'linear-gradient(90deg, #10B981, #22C55E)',
    emptyMessage: 'Celebrate your offers here',
  },
  {
    key: 'rejected',
    label: 'Rejected',
    accentColor: '#F43F5E',
    gradientRibbon: 'linear-gradient(90deg, #F43F5E, #DC2626)',
    emptyMessage: 'Closed applications for reference',
  },
];

export const STATUS_LABELS: Record<JobStatus, string> = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  followup: 'Follow-up',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export const PRIORITY_COLORS: Record<JobPriority, string> = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#E5E7EB',
};

export const PRIORITY_LABELS: Record<JobPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const SWIMLANES: { key: JobPriority; label: string }[] = [
  { key: 'high', label: 'High Priority' },
  { key: 'medium', label: 'Medium Priority' },
  { key: 'low', label: 'Low Priority' },
];

export const COLUMN_SORT_CYCLE: ColumnSortMode[] = [
  'dateAddedDesc',
  'dateAddedAsc',
  'companyAsc',
  'priorityDesc',
];

export const COLUMN_SORT_LABELS: Record<ColumnSortMode, string> = {
  dateAddedDesc: 'Date Added ↓',
  dateAddedAsc: 'Date Added ↑',
  companyAsc: 'Company A-Z',
  priorityDesc: 'Priority ↓',
};

export const PRIORITY_WEIGHT: Record<JobPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export const DEFAULT_SETTINGS = {
  theme: 'dark' as const,
  columnSortPrefs: {} as Record<string, ColumnSortMode>,
  resumeNames: [] as string[],
  statsOpen: false,
  swimlanesEnabled: false,
};

export const SETTINGS_KEYS = {
  theme: 'theme',
  columnSortPrefs: 'columnSortPrefs',
  resumeNames: 'resumeNames',
  statsOpen: 'statsOpen',
  swimlanesEnabled: 'swimlanesEnabled',
} as const;

export const NON_REJECTED_STATUSES: JobStatus[] = [
  'wishlist',
  'applied',
  'followup',
  'interview',
  'offer',
];

export const TERMINAL_STATUSES: JobStatus[] = ['offer', 'rejected'];
