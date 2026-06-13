import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus, ArrowUpDown } from 'lucide-react';
import type { Job, JobStatus, ColumnSortMode } from '../../lib/types';
import type { ColumnConfig } from '../../lib/constants';
import { COLUMN_SORT_CYCLE, COLUMN_SORT_LABELS } from '../../lib/constants';
import { JobCard } from './JobCard';
import { EmptyColumn } from './EmptyColumn';

interface KanbanColumnProps {
  column: ColumnConfig;
  jobs: Job[];
  sortMode: ColumnSortMode;
  onSortChange: (status: JobStatus, mode: ColumnSortMode) => void;
  onAddCard: (status: JobStatus) => void;
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onDuplicate: (job: Job) => void;
  onMoveTo: (id: string, status: JobStatus) => void;
  onStatusChange: (id: string, status: JobStatus) => void;
  compact?: boolean;
}

export function KanbanColumn({
  column,
  jobs,
  sortMode,
  onSortChange,
  onAddCard,
  onEdit,
  onDelete,
  onDuplicate,
  onMoveTo,
  onStatusChange,
  compact = false,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.key,
    data: { type: 'column', status: column.key },
  });

  const cycleSort = () => {
    const idx = COLUMN_SORT_CYCLE.indexOf(sortMode);
    const next = COLUMN_SORT_CYCLE[(idx + 1) % COLUMN_SORT_CYCLE.length];
    onSortChange(column.key, next);
  };

  const hasCards = jobs.length > 0;

  return (
    <div
      className={`flex shrink-0 flex-col overflow-hidden rounded-card border border-gray-200/80 bg-gray-50/50 dark:border-white/[0.06] dark:bg-[#13151C] ${
        compact ? 'min-w-[200px] max-w-[240px]' : 'min-w-[280px] max-w-[320px] w-[300px]'
      } snap-center md:snap-align-none`}
    >
      {/* Gradient ribbon */}
      <div
        className="h-[3px] w-full shrink-0"
        style={{ background: column.gradientRibbon }}
        aria-hidden="true"
      />

      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: column.accentColor }}
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            {column.label}
          </h2>
          <span
            className={`rounded-badge px-1.5 py-0.5 text-xs font-semibold ${
              hasCards
                ? 'text-white'
                : 'bg-gray-200/80 text-gray-500 dark:bg-white/10 dark:text-gray-500'
            }`}
            style={
              hasCards
                ? { backgroundColor: column.accentColor }
                : undefined
            }
          >
            {jobs.length}
          </span>
        </div>
        <button
          type="button"
          onClick={cycleSort}
          className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-300"
          aria-label={`Sort: ${COLUMN_SORT_LABELS[sortMode]}`}
          title={COLUMN_SORT_LABELS[sortMode]}
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        ref={setNodeRef}
        className={`flex flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2 transition-colors ${
          isOver ? 'bg-indigo-500/5 dark:bg-indigo-500/10' : ''
        }`}
        style={{ maxHeight: compact ? '200px' : 'calc(100vh - 340px)', minHeight: compact ? '120px' : '200px' }}
      >
        <SortableContext items={jobs.map((j) => j.id)} strategy={verticalListSortingStrategy}>
          {jobs.length === 0 ? (
            <EmptyColumn status={column.key} />
          ) : (
            jobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onEdit={onEdit}
                onDelete={onDelete}
                onDuplicate={onDuplicate}
                onMoveTo={onMoveTo}
                onStatusChange={onStatusChange}
              />
            ))
          )}
        </SortableContext>
      </div>

      <div className="border-t border-gray-200/80 p-2 dark:border-white/[0.06]">
        <button
          type="button"
          onClick={() => onAddCard(column.key)}
          className="flex w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-gray-300 py-2 text-sm text-gray-500 transition-all hover:border-indigo-500 hover:text-indigo-400 hover:shadow-add-card-hover dark:border-white/10 dark:text-gray-400 dark:hover:border-indigo-500 dark:hover:text-indigo-400"
          aria-label={`Add card to ${column.label}`}
        >
          <Plus className="h-4 w-4" />
          Add card
        </button>
      </div>
    </div>
  );
}
