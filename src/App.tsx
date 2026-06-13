import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { TopNav } from './components/Header/TopNav';
import { ClearFiltersBanner } from './components/Header/FilterPanel';
import { KanbanBoard } from './components/Board/KanbanBoard';
import { StatsPanel } from './components/Stats/StatsPanel';
import { DashboardMetrics } from './components/Stats/DashboardMetrics';
import { JobFormModal } from './components/Modals/JobFormModal';
import { ResumeManager } from './components/Modals/ResumeManager';
import { ShortcutsModal } from './components/Modals/ShortcutsModal';
import { useJobStore } from './hooks/useJobStore';
import { useSearch } from './hooks/useSearch';
import { useTheme } from './hooks/useTheme';
import { useKeyboard } from './hooks/useKeyboard';
import type { Job, JobFormData, JobStatus, ColumnSortMode, ImportMode } from './lib/types';
import {
  buildExportPayload,
  downloadJSON,
  parseImportFile,
  getUniqueResumeNames,
  getJobsDueForFollowUp,
  createActivityEntry,
  duplicateJob,
  getNextColumnOrder,
  moveJobToStatus,
} from './lib/utils';
import { getSetting, setSetting, putAllJobs, putJob, getColumnSortPrefs, setColumnSortPrefs } from './lib/db';

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-surface-light dark:bg-[#0D0F14]">
      <div className="h-14 animate-pulse border-b border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800" />
      <div className="flex gap-4 overflow-hidden p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-[400px] w-[300px] shrink-0 animate-pulse rounded-card bg-gray-200 dark:bg-gray-800"
          />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const {
    jobs,
    loading,
    addJob,
    updateJob,
    deleteJob,
    importJobs,
    setJobsOptimistic,
  } = useJobStore();

  const { theme, toggleTheme, ready: themeReady } = useTheme();

  const [columnSortPrefs, setColumnSortPrefsState] = useState<Record<string, ColumnSortMode>>({});
  const [statsOpen, setStatsOpen] = useState(false);
  const [swimlanesEnabled, setSwimlanesEnabled] = useState(false);
  const [followUpOnlyFilter, setFollowUpOnlyFilter] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<JobStatus>('wishlist');

  const [resumeManagerOpen, setResumeManagerOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [pendingImportJobs, setPendingImportJobs] = useState<Job[]>([]);
  const [activeDragJob, setActiveDragJob] = useState<Job | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  const {
    filters,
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
  } = useSearch(jobs, columnSortPrefs, followUpOnlyFilter);

  useEffect(() => {
    if (loading) return;
    void getSetting<boolean>('statsOpen', false).then(setStatsOpen);
    void getSetting<boolean>('swimlanesEnabled', false).then(setSwimlanesEnabled);
    void getColumnSortPrefs().then(setColumnSortPrefsState);
  }, [loading]);

  const dueFollowUps = useMemo(() => getJobsDueForFollowUp(jobs), [jobs]);

  const resumeEntries = useMemo(() => {
    const map = new Map<string, number>();
    jobs.forEach((j) => {
      if (j.resumeUsed?.trim()) {
        const name = j.resumeUsed.trim();
        map.set(name, (map.get(name) ?? 0) + 1);
      }
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [jobs]);

  const closeAllModals = useCallback(() => {
    setFormOpen(false);
    setEditingJob(null);
    setResumeManagerOpen(false);
    setShortcutsOpen(false);
    setImportDialogOpen(false);
  }, []);

  useKeyboard(
    {
      onNewJob: () => {
        setEditingJob(null);
        setDefaultStatus('applied');
        setFormOpen(true);
      },
      onFocusSearch: () => searchRef.current?.focus(),
      onEscape: closeAllModals,
      onShowShortcuts: () => setShortcutsOpen(true),
    },
    !loading
  );

  const openAddForm = useCallback((status: JobStatus) => {
    setEditingJob(null);
    setDefaultStatus(status);
    setFormOpen(true);
  }, []);

  const openEditForm = useCallback((job: Job) => {
    setEditingJob(job);
    setFormOpen(true);
  }, []);

  const handleSaveJob = useCallback(
    async (data: JobFormData, existingId?: string) => {
      const payload = {
        company: data.company.trim(),
        role: data.role.trim(),
        linkedinUrl: data.linkedinUrl.trim() || undefined,
        resumeUsed: data.resumeUsed.trim() || undefined,
        dateApplied: data.dateApplied,
        salaryRange: data.salaryRange.trim() || undefined,
        contactName: data.contactName.trim() || undefined,
        nextFollowUpDate: data.nextFollowUpDate || undefined,
        priority: data.priority,
        notes: data.notes.trim() || undefined,
        coverLetter: data.coverLetter.trim() || undefined,
        status: data.status,
        applicationScore: data.applicationScore || undefined,
      };

      if (existingId) {
        const existing = jobs.find((j) => j.id === existingId);
        if (!existing) return;

        const activityLog = [...existing.activityLog];
        if (existing.status !== data.status) {
          activityLog.push(
            createActivityEntry(
              'status_change',
              `Moved to ${data.status.charAt(0).toUpperCase() + data.status.slice(1)}`,
              existing.status,
              data.status
            )
          );
        }
        activityLog.push(createActivityEntry('updated', 'Job details updated'));

        await updateJob(existingId, {
          ...payload,
          activityLog,
          ...(existing.status !== data.status
            ? { columnOrder: getNextColumnOrder(jobs, data.status) }
            : {}),
        });
      } else {
        await addJob(payload);
      }
    },
    [jobs, addJob, updateJob]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      if (window.confirm('Delete this job application?')) {
        await deleteJob(id);
      }
    },
    [deleteJob]
  );

  const handleDuplicate = useCallback(
    async (job: Job) => {
      const columnOrder = getNextColumnOrder(jobs, job.status);
      const dup = duplicateJob(job, columnOrder);
      setJobsOptimistic([...jobs, dup]);
      await putJob(dup);
    },
    [jobs, setJobsOptimistic]
  );

  const handleMoveTo = useCallback(
    async (id: string, status: JobStatus) => {
      const { jobs: updated, updatedJob } = moveJobToStatus(jobs, id, status);
      if (!updatedJob) return;
      setJobsOptimistic(updated);
      await putJob(updatedJob);
    },
    [jobs, setJobsOptimistic]
  );

  const handleStatusChange = useCallback(
    (id: string, status: JobStatus) => {
      void handleMoveTo(id, status);
    },
    [handleMoveTo]
  );

  const handleReorder = useCallback(
    async (updated: Job[]) => {
      setJobsOptimistic(updated);
      await putAllJobs(updated);
    },
    [setJobsOptimistic]
  );

  const handleSortChange = useCallback(
    async (status: JobStatus, mode: ColumnSortMode) => {
      const next = { ...columnSortPrefs, [status]: mode };
      setColumnSortPrefsState(next);
      await setColumnSortPrefs(next);
    },
    [columnSortPrefs]
  );

  const handleToggleStats = useCallback(async () => {
    const next = !statsOpen;
    setStatsOpen(next);
    await setSetting('statsOpen', next);
  }, [statsOpen]);

  const handleToggleSwimlanes = useCallback(async () => {
    const next = !swimlanesEnabled;
    setSwimlanesEnabled(next);
    await setSetting('swimlanesEnabled', next);
  }, [swimlanesEnabled]);

  const handleExport = useCallback(() => {
    downloadJSON(buildExportPayload(jobs));
  }, [jobs]);

  const handleImportFileSelect = useCallback(() => {
    importFileRef.current?.click();
  }, []);

  const handleImportFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fileName = file.name.toLowerCase();
      const isPdf = fileName.endsWith('.pdf') || file.type === 'application/pdf';
      const isWord =
        fileName.endsWith('.doc') ||
        fileName.endsWith('.docx') ||
        file.type === 'application/msword' ||
        file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

      try {
        if (isPdf || isWord) {
          // For PDF/Word files, attempt to read as text and extract embedded JSON.
          // This supports the use-case of a JSON export saved with a .pdf/.docx extension,
          // or a Word/PDF document whose body contains a valid JSON payload.
          const content = await file.text();
          // Try to find a JSON object or array within the file text
          const jsonMatch = content.match(/(\{[\s\S]*\}|\[[\s\S]*\])/m);
          if (!jsonMatch) {
            throw new Error(
              `Could not extract job data from this ${isPdf ? 'PDF' : 'Word'} file.\n\nPlease use a JSON export file (.json) from Job Tracker, or ensure your document contains valid JSON job data.`
            );
          }
          const parsed = parseImportFile(jsonMatch[0]);
          setPendingImportJobs(parsed);
          setImportDialogOpen(true);
        } else {
          // Default: treat as JSON
          const content = await file.text();
          const parsed = parseImportFile(content);
          setPendingImportJobs(parsed);
          setImportDialogOpen(true);
        }
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Import failed');
      }
      e.target.value = '';
    },
    []
  );

  const handleImportConfirm = useCallback(
    async (mode: ImportMode) => {
      await importJobs(pendingImportJobs, mode);
      setImportDialogOpen(false);
      setPendingImportJobs([]);
    },
    [importJobs, pendingImportJobs]
  );

  const handleRenameResume = useCallback(
    async (oldName: string, newName: string) => {
      const updated = jobs.map((j) =>
        j.resumeUsed === oldName ? { ...j, resumeUsed: newName, updatedAt: Date.now() } : j
      );
      setJobsOptimistic(updated);
      await putAllJobs(updated);
    },
    [jobs, setJobsOptimistic]
  );

  const handleClearFilters = useCallback(() => {
    clearAllFilters();
    setFollowUpOnlyFilter(false);
  }, [clearAllFilters]);

  if (loading || !themeReady) {
    return <LoadingSkeleton />;
  }

  const showEmptyResults = filteredJobs.length === 0 && jobs.length > 0;

  return (
    <div className="min-h-screen bg-surface-light dark:bg-[#0D0F14]">
      <TopNav
        searchValue={filters.search}
        onSearchChange={setSearch}
        searchRef={searchRef}
        filters={filters}
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters || followUpOnlyFilter}
        resumeOptions={resumeOptions}
        onToggleStatus={toggleStatusFilter}
        onSetPriority={setPriorityFilter}
        onSetResume={setResumeFilter}
        onClearFilters={handleClearFilters}
        statsOpen={statsOpen}
        onToggleStats={handleToggleStats}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenResumeManager={() => setResumeManagerOpen(true)}
        onExport={handleExport}
        onImport={handleImportFileSelect}
        onShowShortcuts={() => setShortcutsOpen(true)}
        swimlanesEnabled={swimlanesEnabled}
        onToggleSwimlanes={handleToggleSwimlanes}
        onAddJob={() => openAddForm('applied')}
      />

      {dueFollowUps.length > 0 && !followUpOnlyFilter && (
        <div className="sticky top-14 z-30 border-b border-amber-200 bg-amber-50 px-4 py-2 dark:border-amber-800 dark:bg-amber-900/20">
          <button
            type="button"
            onClick={() => setFollowUpOnlyFilter(true)}
            className="text-sm font-medium text-amber-800 hover:underline dark:text-amber-300"
          >
            ⏰ You have {dueFollowUps.length} follow-up{dueFollowUps.length !== 1 ? 's' : ''} due
            today. View them →
          </button>
        </div>
      )}

      {followUpOnlyFilter && (
        <div className="sticky top-14 z-30 border-b border-amber-200 bg-amber-50 px-4 py-2 dark:border-amber-800 dark:bg-amber-900/20">
          <div className="flex items-center justify-between">
            <span className="text-sm text-amber-800 dark:text-amber-300">
              Showing follow-ups due today
            </span>
            <button
              type="button"
              onClick={() => setFollowUpOnlyFilter(false)}
              className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[100vw] px-4 py-4">
        <DashboardMetrics jobs={jobs} />
        <StatsPanel jobs={jobs} open={statsOpen} />

        {showEmptyResults ? (
          <ClearFiltersBanner onClear={handleClearFilters} />
        ) : (
          <KanbanBoard
            jobs={jobs}
            columnSortPrefs={columnSortPrefs}
            swimlanesEnabled={swimlanesEnabled}
            getJobsForColumn={getJobsForColumn}
            getJobsForSwimlane={getJobsForSwimlane}
            onSortChange={handleSortChange}
            onAddCard={openAddForm}
            onEdit={openEditForm}
            onDelete={handleDelete}
            onDuplicate={handleDuplicate}
            onMoveTo={handleMoveTo}
            onStatusChange={handleStatusChange}
            onReorder={handleReorder}
            activeDragJob={activeDragJob}
            setActiveDragJob={setActiveDragJob}
          />
        )}
      </main>

      <JobFormModal
        open={formOpen}
        job={editingJob}
        defaultStatus={defaultStatus}
        allJobs={jobs}
        resumeOptions={getUniqueResumeNames(jobs)}
        onClose={() => {
          setFormOpen(false);
          setEditingJob(null);
        }}
        onSave={handleSaveJob}
      />

      <ResumeManager
        open={resumeManagerOpen}
        resumes={resumeEntries}
        onClose={() => setResumeManagerOpen(false)}
        onRename={handleRenameResume}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <input
        ref={importFileRef}
        type="file"
        accept=".json,application/json,.pdf,application/pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        aria-hidden="true"
        onChange={handleImportFile}
      />

      {importDialogOpen && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/40"
            onClick={() => setImportDialogOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-dialog-title"
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-card bg-white p-6 shadow-2xl dark:bg-card-dark"
          >
            <h2 id="import-dialog-title" className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
              Import Jobs
            </h2>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              Found {pendingImportJobs.length} job{pendingImportJobs.length !== 1 ? 's' : ''}. How
              would you like to import?
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleImportConfirm('merge')}
                className="rounded-input bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                Merge with existing
              </button>
              <button
                type="button"
                onClick={() => void handleImportConfirm('replace')}
                className="rounded-input border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-900/20"
              >
                Replace all data
              </button>
              <button
                type="button"
                onClick={() => setImportDialogOpen(false)}
                className="rounded-input px-4 py-2.5 text-sm text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Cancel
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
