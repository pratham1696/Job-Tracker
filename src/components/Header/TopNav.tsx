import {
  Briefcase,
  BarChart3,
  Moon,
  Sun,
  FileText,
  Download,
  Upload,
  HelpCircle,
  LayoutGrid,
  Rows3,
  Plus,
} from 'lucide-react';
import { SearchBar } from './SearchBar';
import { FilterPanel } from './FilterPanel';
import type { FilterState, JobStatus, JobPriority } from '../../lib/types';

interface TopNavProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchRef: React.RefObject<HTMLInputElement>;
  filters: FilterState;
  activeFilterCount: number;
  hasActiveFilters: boolean;
  resumeOptions: string[];
  onToggleStatus: (status: JobStatus) => void;
  onSetPriority: (priority: JobPriority | 'all') => void;
  onSetResume: (resume: string) => void;
  onClearFilters: () => void;
  statsOpen: boolean;
  onToggleStats: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenResumeManager: () => void;
  onExport: () => void;
  onImport: () => void;
  onShowShortcuts: () => void;
  swimlanesEnabled: boolean;
  onToggleSwimlanes: () => void;
  onAddJob: () => void;
}

export function TopNav({
  searchValue,
  onSearchChange,
  searchRef,
  filters,
  activeFilterCount,
  hasActiveFilters,
  resumeOptions,
  onToggleStatus,
  onSetPriority,
  onSetResume,
  onClearFilters,
  statsOpen,
  onToggleStats,
  theme,
  onToggleTheme,
  onOpenResumeManager,
  onExport,
  onImport,
  onShowShortcuts,
  swimlanesEnabled,
  onToggleSwimlanes,
  onAddJob,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-sm transition-colors duration-theme dark:border-white/[0.06] dark:bg-[#0D0F14]/95">
      <div className="mx-auto flex h-14 items-center gap-3 px-4">
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-input bg-blue-600 text-white">
            <Briefcase className="h-4 w-4" />
          </div>
          <span className="hidden text-lg font-bold text-gray-900 dark:text-gray-100 sm:inline">
            JobTrack
          </span>
        </div>

        <div className="flex flex-1 justify-center px-2">
          <SearchBar ref={searchRef} value={searchValue} onChange={onSearchChange} />
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={onAddJob}
            className="inline-flex items-center gap-1.5 rounded-input bg-cta-gradient px-3 py-2 text-sm font-semibold text-white shadow-md transition-all hover:brightness-110 hover:shadow-lg sm:px-3.5"
            aria-label="Add new job"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add job</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="hidden rounded-input px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 sm:inline"
            >
              Clear filters
            </button>
          )}

          <FilterPanel
            filters={filters}
            activeFilterCount={activeFilterCount}
            resumeOptions={resumeOptions}
            onToggleStatus={onToggleStatus}
            onSetPriority={onSetPriority}
            onSetResume={onSetResume}
            onClearAll={onClearFilters}
          />

          <button
            type="button"
            onClick={onToggleSwimlanes}
            className={`rounded-input p-2 transition-colors ${
              swimlanesEnabled
                ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
            }`}
            aria-label={swimlanesEnabled ? 'Switch to standard kanban' : 'Switch to swimlanes view'}
            title={swimlanesEnabled ? 'Standard Kanban' : 'Priority Swimlanes'}
          >
            {swimlanesEnabled ? <LayoutGrid className="h-5 w-5" /> : <Rows3 className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onToggleStats}
            className={`rounded-input p-2 transition-colors ${
              statsOpen
                ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                : 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
            }`}
            aria-label="Toggle statistics panel"
            aria-pressed={statsOpen}
          >
            <BarChart3 className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-input p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onOpenResumeManager}
            className="hidden rounded-input p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 sm:block"
            aria-label="Resume manager"
          >
            <FileText className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onExport}
            className="hidden rounded-input p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 sm:block"
            aria-label="Export jobs"
          >
            <Download className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onImport}
            className="hidden rounded-input p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 sm:block"
            aria-label="Import jobs"
          >
            <Upload className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onShowShortcuts}
            className="rounded-input p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            aria-label="Keyboard shortcuts"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
