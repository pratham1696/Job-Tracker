import type { Job } from '../../lib/types';
import { getJobsDueForFollowUp } from '../../lib/utils';

interface DashboardMetricsProps {
  jobs: Job[];
}

interface MetricTile {
  label: string;
  value: number;
  color: string;
  pill: string;
  pillClass: string;
}

export function DashboardMetrics({ jobs }: DashboardMetricsProps) {
  const totalApplied = jobs.filter((j) => j.status !== 'wishlist').length;
  const inInterview = jobs.filter((j) => j.status === 'interview').length;
  const offers = jobs.filter((j) => j.status === 'offer').length;
  const followUpsDue = getJobsDueForFollowUp(jobs).length;

  const tiles: MetricTile[] = [
    {
      label: 'Total Applied',
      value: totalApplied,
      color: '#6366F1',
      pill: 'Pipeline',
      pillClass: 'bg-indigo-500/15 text-indigo-400',
    },
    {
      label: 'In Interview',
      value: inInterview,
      color: '#14B8A6',
      pill: 'Active',
      pillClass: 'bg-teal-500/15 text-teal-400',
    },
    {
      label: 'Offers',
      value: offers,
      color: '#10B981',
      pill: 'Wins',
      pillClass: 'bg-emerald-500/15 text-emerald-400',
    },
    {
      label: 'Follow-ups Due',
      value: followUpsDue,
      color: '#F59E0B',
      pill: followUpsDue > 0 ? 'Action needed' : 'Clear',
      pillClass:
        followUpsDue > 0
          ? 'bg-amber-500/15 text-amber-400'
          : 'bg-gray-500/15 text-gray-400',
    },
  ];

  return (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className="rounded-card border border-white/[0.06] bg-card-dark p-4 shadow-card-dark dark:bg-[#13151C]"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
              {tile.label}
            </span>
            <span className={`rounded-badge px-2 py-0.5 text-[10px] font-semibold ${tile.pillClass}`}>
              {tile.pill}
            </span>
          </div>
          <p className="text-3xl font-bold tabular-nums" style={{ color: tile.color }}>
            {tile.value}
          </p>
        </div>
      ))}
    </div>
  );
}
