import { useState, useRef, useEffect } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Linkedin, MoreHorizontal, Star } from 'lucide-react';
import type { Job, JobStatus, JobPriority } from '../../lib/types';
import { STATUS_LABELS, COLUMNS } from '../../lib/constants';
import { formatDaysSinceApplied, isFollowUpDueTodayOrPast } from '../../lib/utils';

interface JobCardProps {
  job: Job;
  onEdit: (job: Job) => void;
  onDelete: (id: string) => void;
  onDuplicate: (job: Job) => void;
  onMoveTo: (id: string, status: JobStatus) => void;
  onStatusChange: (id: string, status: JobStatus) => void;
}

const PRIORITY_DOT: Record<JobPriority, string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-500',
  low: 'bg-gray-500',
};

export function JobCard({
  job,
  onEdit,
  onDelete,
  onDuplicate,
  onMoveTo,
  onStatusChange,
}: JobCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: job.id, data: { type: 'job', job } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const showFollowUpBanner =
    job.nextFollowUpDate &&
    isFollowUpDueTodayOrPast(job.nextFollowUpDate) &&
    job.status !== 'offer' &&
    job.status !== 'rejected';

  const showOfferBanner = job.status === 'offer';

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const column = COLUMNS.find((c) => c.key === job.status);
  const priority = job.priority ?? 'low';
  const score = job.applicationScore ?? 0;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative overflow-hidden rounded-card border border-gray-100 bg-white shadow-card dark:border-white/[0.06] dark:bg-[#13151C] dark:shadow-card-dark"
      {...attributes}
      {...listeners}
    >
      {/* Column accent bar */}
      <span
        className="absolute bottom-0 left-0 top-0 w-[3px] rounded-l-card"
        style={{ backgroundColor: column?.accentColor ?? '#6366F1' }}
        aria-hidden="true"
      />

      {/* Priority dot */}
      <span
        className={`absolute right-2.5 top-2.5 z-10 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-[#13151C] ${PRIORITY_DOT[priority]}`}
        title={`${priority} priority`}
        aria-label={`${priority} priority`}
      />

      {showFollowUpBanner && (
        <div className="border-b border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-400">
          ⏰ Follow-up due today
        </div>
      )}

      {showOfferBanner && (
        <div className="border-b border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400">
          🎉 Offer received!
        </div>
      )}

      <div className="p-3 pl-4">
        <div className="mb-1 flex items-start justify-between gap-2 pr-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-gray-900 dark:text-gray-100">
              {job.company}
            </h3>
            <p className="truncate text-sm text-gray-600 dark:text-gray-400">{job.role}</p>
          </div>
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(!menuOpen);
              }}
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-200"
              aria-label="Job options menu"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div
                className="absolute right-0 top-full z-50 mt-1 w-44 rounded-input border border-gray-200 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-[#13151C]"
                role="menu"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-white/5"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onEdit(job);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-white/5"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onDuplicate(job);
                  }}
                >
                  Duplicate
                </button>
                <div className="relative group/move">
                  <button
                    type="button"
                    role="menuitem"
                    className="w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-white/5"
                  >
                    Move to →
                  </button>
                  <div className="absolute left-full top-0 hidden w-36 rounded-input border border-gray-200 bg-white py-1 shadow-lg group-hover/move:block dark:border-white/10 dark:bg-[#13151C]">
                    {COLUMNS.filter((c) => {
                      if (c.key === job.status) return false;
                      // From 'applied', user can only move to 'offer' or 'rejected'
                      if (job.status === 'applied') return c.key === 'offer' || c.key === 'rejected';
                      return true;
                    }).map((col) => (
                      <button
                        key={col.key}
                        type="button"
                        className="w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-white/5"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpen(false);
                          onMoveTo(job.id, col.key);
                        }}
                      >
                        {col.label}
                      </button>
                    ))}
                  </div>
                </div>
                <hr className="my-1 border-gray-100 dark:border-white/10" />
                <button
                  type="button"
                  role="menuitem"
                  className="w-full px-3 py-1.5 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onDelete(job.id);
                  }}
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mb-2 flex flex-wrap items-center gap-2">
          <div className="relative" ref={statusRef}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStatusOpen(!statusOpen);
              }}
              className="inline-flex items-center gap-1 rounded-badge px-2 py-0.5 text-xs font-medium text-white"
              style={{ backgroundColor: column?.accentColor }}
              aria-label={`Status: ${STATUS_LABELS[job.status]}. Click to change`}
            >
              {STATUS_LABELS[job.status]}
            </button>
            {statusOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 w-36 rounded-input border border-gray-200 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-[#13151C]">
                {COLUMNS.filter((col) => {
                  // From 'applied', only allow moving to 'offer' or 'rejected'
                  if (job.status === 'applied' && col.key !== 'applied') {
                    return col.key === 'offer' || col.key === 'rejected';
                  }
                  return true;
                }).map((col) => (
                  <button
                    key={col.key}
                    type="button"
                    className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-white/5 ${
                      col.key === job.status ? 'font-semibold' : ''
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setStatusOpen(false);
                      onStatusChange(job.id, col.key);
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: col.accentColor }}
                    />
                    {col.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {job.resumeUsed && (
            <span className="rounded-badge bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-white/5 dark:text-gray-300">
              {job.resumeUsed}
            </span>
          )}
        </div>

        <div className="mb-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>{formatDaysSinceApplied(job.dateApplied)}</span>
          {job.linkedinUrl && (
            <a
              href={job.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="rounded p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20"
              aria-label={`Open ${job.company} on LinkedIn`}
            >
              <Linkedin className="h-4 w-4" />
            </a>
          )}
        </div>

        {/* Star rating footer */}
        <div
          className="flex items-center gap-0.5 border-t border-gray-100 pt-2 dark:border-white/[0.06]"
          aria-label={score > 0 ? `Excitement: ${score} of 5 stars` : 'No excitement rating'}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${
                i < score
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-gray-200 dark:text-gray-700'
              }`}
            />
          ))}
          {score === 0 && (
            <span className="ml-1 text-[10px] text-gray-400">Rate this role</span>
          )}
        </div>
      </div>
    </div>
  );
}
