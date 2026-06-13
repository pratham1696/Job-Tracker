export type JobStatus =
  | 'wishlist'
  | 'applied'
  | 'followup'
  | 'interview'
  | 'offer'
  | 'rejected';

export type JobPriority = 'low' | 'medium' | 'high';

export interface ActivityEntry {
  id: string;
  type: 'status_change' | 'created' | 'updated' | 'duplicated';
  fromStatus?: JobStatus;
  toStatus?: JobStatus;
  message: string;
  timestamp: number;
}

export interface Job {
  id: string;
  company: string;
  role: string;
  linkedinUrl?: string;
  resumeUsed?: string;
  dateApplied: string;
  salaryRange?: string;
  notes?: string;
  coverLetter?: string;
  status: JobStatus;
  priority?: JobPriority;
  contactName?: string;
  nextFollowUpDate?: string;
  applicationScore?: number;
  activityLog: ActivityEntry[];
  columnOrder: number;
  createdAt: number;
  updatedAt: number;
}

export type ColumnSortMode =
  | 'dateAddedDesc'
  | 'dateAddedAsc'
  | 'companyAsc'
  | 'priorityDesc';

export interface ColumnSortPrefs {
  [status: string]: ColumnSortMode;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  columnSortPrefs: ColumnSortPrefs;
  resumeNames: string[];
  statsOpen: boolean;
  swimlanesEnabled: boolean;
}

export interface FilterState {
  search: string;
  statuses: JobStatus[];
  priority: JobPriority | 'all';
  resumeUsed: string;
}

export type ImportMode = 'replace' | 'merge';

export interface JobFormData {
  company: string;
  role: string;
  linkedinUrl: string;
  resumeUsed: string;
  dateApplied: string;
  salaryRange: string;
  contactName: string;
  nextFollowUpDate: string;
  priority: JobPriority;
  notes: string;
  coverLetter: string;
  status: JobStatus;
  applicationScore: number;
}

export interface ExportPayload {
  version: 1;
  exportedAt: string;
  jobs: Job[];
}
