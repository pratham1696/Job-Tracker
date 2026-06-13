import { useState, useRef, useEffect } from 'react';
import { Filter, X } from 'lucide-react';
import type { FilterState, JobStatus, JobPriority } from '../../lib/types';
import { COLUMNS, STATUS_LABELS } from '../../lib/constants';

interface FilterPanelProps {
  filters: FilterState;
  activeFilterCount: number;
  resumeOptions: string[];
  onToggleStatus: (status: JobStatus) => void;
  onSetPriority: (priority: JobPriority | 'all') => void;
  onSetResume: (resume: string) => void;
  onClearAll: () => void;
}

export function FilterPanel({
  filters,
  activeFilterCount,
  resumeOptions,
  onToggleStatus,
  onSetPriority,
  onSetResume,
  onClearAll,
}: FilterPanelProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasFilters =
    filters.statuses.length > 0 ||
    filters.priority !== 'all' ||
    !!filters.resumeUsed;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative rounded-input p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
        aria-label={`Filters${activeFilterCount > 0 ? `, ${activeFilterCount} active` : ''}`}
        aria-expanded={open}
      >
        <Filter className="h-5 w-5" />
        {activeFilterCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
            {activeFilterCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-card border border-gray-200 bg-white p-4 shadow-xl dark:border-gray-600 dark:bg-card-dark">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Filters</h3>
            {hasFilters && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-xs text-blue-600 hover:underline dark:text-blue-400"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="mb-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Status
            </p>
            <div className="space-y-1.5">
              {COLUMNS.map((col) => (
                <label
                  key={col.key}
                  className="flex cursor-pointer items-center gap-2 text-sm text-gray-700 dark:text-gray-300"
                >
                  <input
                    type="checkbox"
                    checked={filters.statuses.includes(col.key)}
                    onChange={() => onToggleStatus(col.key)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: col.accentColor }}
                  />
                  {STATUS_LABELS[col.key]}
                </label>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Priority
            </p>
            <div className="flex flex-wrap gap-2">
              {(['all', 'high', 'medium', 'low'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSetPriority(p)}
                  className={`rounded-badge px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    filters.priority === p
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  {p === 'all' ? 'All' : p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Resume Used
            </p>
            <select
              value={filters.resumeUsed}
              onChange={(e) => onSetResume(e.target.value)}
              className="w-full rounded-input border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:focus:ring-blue-900/30"
              aria-label="Filter by resume"
            >
              <option value="">All resumes</option>
              {resumeOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

export function ClearFiltersBanner({
  onClear,
}: {
  onClear: () => void;
}) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-card border border-dashed border-gray-300 bg-white px-6 py-12 dark:border-gray-600 dark:bg-card-dark">
      <p className="text-gray-500 dark:text-gray-400">No jobs match your filters</p>
      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center gap-1 rounded-input bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
      >
        <X className="h-4 w-4" />
        Clear filters
      </button>
    </div>
  );
}
