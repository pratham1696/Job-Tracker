import { MiniBarChart } from './MiniBarChart';
import type { Job } from '../../lib/types';
import { computeStats } from '../../lib/utils';

interface StatsPanelProps {
  jobs: Job[];
  open: boolean;
}

export function StatsPanel({ jobs, open }: StatsPanelProps) {
  if (!open) return null;

  const stats = computeStats(jobs);

  return (
    <div className="mb-4 rounded-card border border-gray-200 bg-white p-4 shadow-card transition-colors duration-theme dark:border-gray-700 dark:bg-card-dark">
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Applications" value={stats.total.toString()} />
        <StatCard label="This Week" value={stats.thisWeek.toString()} />
        <StatCard label="This Month" value={stats.thisMonth.toString()} />
        <StatCard
          label="Interview Conversion"
          value={`${stats.interviewConversion}%`}
        />
        <StatCard label="Offer Rate" value={`${stats.offerRate}%`} />
        <StatCard
          label="Avg Days to Interview"
          value={stats.avgDaysToInterview > 0 ? `${stats.avgDaysToInterview}d` : '—'}
        />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <MiniBarChart statusCounts={stats.statusCounts} />
        {stats.avgScore > 0 && (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Avg excitement score:{' '}
            <span className="font-semibold text-amber-500">
              {stats.avgScore.toFixed(1)} / 5
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-input bg-gray-50 px-3 py-2.5 dark:bg-gray-800/50">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
    </div>
  );
}
