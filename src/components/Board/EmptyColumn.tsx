import type { JobStatus } from '../../lib/types';
import { COLUMNS } from '../../lib/constants';

interface EmptyColumnProps {
  status: JobStatus;
}

const EMPTY_ICONS: Record<JobStatus, JSX.Element> = {
  wishlist: (
    <svg viewBox="0 0 48 48" fill="none" className="h-12 w-12" aria-hidden="true">
      <path
        d="M24 8l2.5 7.5H34l-6 4.5 2.5 7.5L24 23l-6.5 4.5 2.5-7.5-6-4.5h7.5L24 8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  ),
  applied: (
    <svg viewBox="0 0 48 48" fill="none" className="h-12 w-12" aria-hidden="true">
      <rect x="10" y="8" width="28" height="32" rx="3" stroke="currentColor" strokeWidth="2" />
      <path d="M16 18h16M16 24h12M16 30h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  followup: (
    <svg viewBox="0 0 48 48" fill="none" className="h-12 w-12" aria-hidden="true">
      <circle cx="24" cy="24" r="14" stroke="currentColor" strokeWidth="2" />
      <path d="M24 16v8l5 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  interview: (
    <svg viewBox="0 0 48 48" fill="none" className="h-12 w-12" aria-hidden="true">
      <path
        d="M8 32V18l16-8 16 8v14l-16 8-16-8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M24 10v28M8 18l16 8 16-8" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
  offer: (
    <svg viewBox="0 0 48 48" fill="none" className="h-12 w-12" aria-hidden="true">
      <path
        d="M12 20h24v18a4 4 0 01-4 4H16a4 4 0 01-4-4V20z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M12 20l12-8 12 8" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  ),
  rejected: (
    <svg viewBox="0 0 48 48" fill="none" className="h-12 w-12" aria-hidden="true">
      <circle cx="24" cy="24" r="14" stroke="currentColor" strokeWidth="2" />
      <path d="M18 18l12 12M30 18L18 30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
};

export function EmptyColumn({ status }: EmptyColumnProps) {
  const column = COLUMNS.find((c) => c.key === status)!;

  return (
    <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
      <div className="mb-3 text-gray-300 dark:text-gray-600">{EMPTY_ICONS[status]}</div>
      <p className="text-sm text-gray-400 dark:text-gray-500">{column.emptyMessage}</p>
    </div>
  );
}
