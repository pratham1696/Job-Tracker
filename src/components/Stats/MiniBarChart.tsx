import { COLUMNS } from '../../lib/constants';
import type { JobStatus } from '../../lib/types';

interface MiniBarChartProps {
  statusCounts: Record<JobStatus, number>;
}

export function MiniBarChart({ statusCounts }: MiniBarChartProps) {
  const max = Math.max(...Object.values(statusCounts), 1);

  return (
    <div className="flex-1">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        Applications by Status
      </p>
      <div className="flex items-end gap-2" style={{ height: 80 }}>
        {COLUMNS.map((col) => {
          const count = statusCounts[col.key];
          const height = Math.max((count / max) * 100, count > 0 ? 8 : 2);
          return (
            <div key={col.key} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                {count}
              </span>
              <div
                className="w-full rounded-t transition-all duration-300"
                style={{
                  height: `${height}%`,
                  backgroundColor: col.accentColor,
                  minHeight: count > 0 ? 8 : 2,
                }}
                title={`${col.label}: ${count}`}
                aria-label={`${col.label}: ${count} jobs`}
              />
              <span className="truncate text-[9px] text-gray-400 dark:text-gray-500">
                {col.label.slice(0, 4)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
