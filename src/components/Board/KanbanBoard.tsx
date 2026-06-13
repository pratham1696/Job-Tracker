import { useCallback } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import type { Job, JobStatus, ColumnSortMode, JobPriority } from '../../lib/types';
import { COLUMNS, SWIMLANES } from '../../lib/constants';
import { KanbanColumn } from './KanbanColumn';
import { JobCard } from './JobCard';

interface KanbanBoardProps {
  jobs: Job[];
  columnSortPrefs: Record<string, ColumnSortMode>;
  swimlanesEnabled: boolean;
  getJobsForColumn: (status: JobStatus) => Job[];
  getJobsForSwimlane: (status: JobStatus, priority: JobPriority) => Job[];
  onSortChange: (status: JobStatus, mode: ColumnSortMode) => void;
  onAddCard: (status: JobStatus) => void;
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onDuplicate: (job: Job) => void;
  onMoveTo: (id: string, status: JobStatus) => void;
  onStatusChange: (id: string, status: JobStatus) => void;
  onReorder: (jobs: Job[]) => void;
  activeDragJob: Job | null;
  setActiveDragJob: (job: Job | null) => void;
}

export function KanbanBoard({
  jobs,
  columnSortPrefs,
  swimlanesEnabled,
  getJobsForColumn,
  getJobsForSwimlane,
  onSortChange,
  onAddCard,
  onEdit,
  onDelete,
  onDuplicate,
  onMoveTo,
  onStatusChange,
  onReorder,
  activeDragJob,
  setActiveDragJob,
}: KanbanBoardProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const job = jobs.find((j) => j.id === event.active.id);
      if (job) setActiveDragJob(job);
    },
    [jobs, setActiveDragJob]
  );

  const resolveDropStatus = useCallback((over: DragEndEvent['over']): JobStatus | null => {
    if (!over) return null;
    const overData = over.data.current;
    if (overData?.type === 'column') return overData.status as JobStatus;
    if (overData?.type === 'job') return (overData.job as Job).status;
    if (COLUMNS.some((c) => c.key === over.id)) return over.id as JobStatus;
    return null;
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveDragJob(null);

      if (!over) return;

      const activeId = active.id as string;
      const activeJob = jobs.find((j) => j.id === activeId);
      if (!activeJob) return;

      const overId = over.id as string;
      const targetStatus = resolveDropStatus(over) ?? activeJob.status;

      if (activeJob.status !== targetStatus) {
        onMoveTo(activeId, targetStatus);
        return;
      }

      if (activeId === overId) return;

      const columnJobs = jobs
        .filter((j) => j.status === activeJob.status)
        .sort((a, b) => a.columnOrder - b.columnOrder);

      const oldIndex = columnJobs.findIndex((j) => j.id === activeId);
      const newIndex = columnJobs.findIndex((j) => j.id === overId);

      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(columnJobs, oldIndex, newIndex);
      const orderMap = new Map(reordered.map((j, i) => [j.id, i]));

      const updated = jobs.map((j) =>
        j.status === activeJob.status && orderMap.has(j.id)
          ? { ...j, columnOrder: orderMap.get(j.id)!, updatedAt: Date.now() }
          : j
      );
      onReorder(updated);
    },
    [jobs, onMoveTo, onReorder, resolveDropStatus, setActiveDragJob]
  );

  const cardHandlers = {
    onEdit,
    onDelete,
    onDuplicate,
    onMoveTo,
    onStatusChange,
  };

  if (swimlanesEnabled) {
    return (
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="overflow-x-auto pb-4">
          <div className="inline-block min-w-full">
            <div className="mb-2 grid grid-cols-[120px_repeat(6,minmax(200px,1fr))] gap-2 px-2">
              <div />
              {COLUMNS.map((col) => (
                <div
                  key={col.key}
                  className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400"
                  style={{ color: col.accentColor }}
                >
                  {col.label}
                </div>
              ))}
            </div>
            {SWIMLANES.map((lane) => (
              <div
                key={lane.key}
                className="mb-3 grid grid-cols-[120px_repeat(6,minmax(200px,1fr))] gap-2 px-2"
              >
                <div className="flex items-center justify-end pr-2 text-xs font-semibold text-gray-600 dark:text-gray-400">
                  {lane.label}
                </div>
                {COLUMNS.map((col) => (
                  <KanbanColumn
                    key={`${lane.key}-${col.key}`}
                    column={col}
                    jobs={getJobsForSwimlane(col.key, lane.key)}
                    sortMode={columnSortPrefs[col.key] ?? 'dateAddedDesc'}
                    onSortChange={onSortChange}
                    onAddCard={onAddCard}
                    compact
                    {...cardHandlers}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <DragOverlay>
          {activeDragJob ? (
            <div className="rotate-2 opacity-90">
              <JobCard job={activeDragJob} {...cardHandlers} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory md:snap-none px-1">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.key}
            column={col}
            jobs={getJobsForColumn(col.key)}
            sortMode={columnSortPrefs[col.key] ?? 'dateAddedDesc'}
            onSortChange={onSortChange}
            onAddCard={onAddCard}
            {...cardHandlers}
          />
        ))}
      </div>
      <DragOverlay>
        {activeDragJob ? (
          <div className="rotate-2 opacity-90">
            <JobCard job={activeDragJob} {...cardHandlers} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
