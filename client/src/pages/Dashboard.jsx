import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Send,
  CalendarClock,
  Trophy,
  XCircle,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  FileText,
  Clock,
  BellRing,
  StickyNote,
  Building2,
  ArrowRight,
} from 'lucide-react';

import * as analyticsApi from '../api/analyticsApi.js';
import StatCard from '../components/ui/StatCard.jsx';
import ChartCard from '../components/ui/ChartCard.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Button from '../components/ui/Button.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

import StatusBarChart from '../components/charts/StatusBarChart.jsx';
import ApplicationsOverTimeChart from '../components/charts/ApplicationsOverTimeChart.jsx';
import InterviewsPerWeekChart from '../components/charts/InterviewsPerWeekChart.jsx';
import SourcePieChart from '../components/charts/SourcePieChart.jsx';
import ActivityCard from '../components/dashboard/ActivityCard.jsx';

import { prettyEnum } from '../utils/statusColor.js';
import { formatDate, formatDateTime, fromNow } from '../utils/formatDate.js';

const EMPTY_DASHBOARD = {
  totalApplications: 0,
  appliedThisWeek: 0,
  interviewsScheduled: 0,
  offersReceived: 0,
  rejections: 0,
  responseRate: 0,
  recentApplications: [],
  upcomingInterviews: [],
  pendingFollowUps: [],
  recentNotes: [],
};

const EMPTY_CHARTS = {
  applicationsByStatus: [],
  applicationsBySource: [],
  applicationsOverTime: [],
  interviewsPerWeek: [],
};

function Dashboard() {
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [charts, setCharts] = useState(EMPTY_CHARTS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashboardData, chartsData] = await Promise.all([
        analyticsApi.getDashboard(),
        analyticsApi.getCharts(),
      ]);
      setDashboard({ ...EMPTY_DASHBOARD, ...dashboardData });
      setCharts({ ...EMPTY_CHARTS, ...chartsData });
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || 'Failed to load your dashboard.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Loading your dashboard…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <EmptyState
          icon={AlertTriangle}
          title="Couldn't load the dashboard"
          message={error}
          action={
            <Button variant="primary" onClick={load}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  const stats = [
    {
      label: 'Total applications',
      value: dashboard.totalApplications,
      icon: Briefcase,
      accent: 'indigo',
      helper: 'All tracked applications',
    },
    {
      label: 'Applied this week',
      value: dashboard.appliedThisWeek,
      icon: Send,
      accent: 'blue',
      helper: 'Since Monday',
    },
    {
      label: 'Interviews scheduled',
      value: dashboard.interviewsScheduled,
      icon: CalendarClock,
      accent: 'violet',
      helper: 'Upcoming & pending',
    },
    {
      label: 'Offers received',
      value: dashboard.offersReceived,
      icon: Trophy,
      accent: 'green',
      helper: 'Offers on the table',
    },
    {
      label: 'Rejections',
      value: dashboard.rejections,
      icon: XCircle,
      accent: 'red',
      helper: 'Closed as rejected',
    },
    {
      label: 'Response rate',
      value: `${dashboard.responseRate}%`,
      icon: TrendingUp,
      accent: 'orange',
      helper: 'Replies vs. applied',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            A snapshot of your job search and what needs attention next.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
          <Link to="/applications/new">
            <Button variant="primary" size="sm">
              New application
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            icon={stat.icon}
            label={stat.label}
            value={stat.value}
            helper={stat.helper}
            accent={stat.accent}
          />
        ))}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Applications by status">
          {charts.applicationsByStatus.length ? (
            <StatusBarChart data={charts.applicationsByStatus} />
          ) : (
            <ChartEmpty message="No applications to chart yet." />
          )}
        </ChartCard>

        <ChartCard title="Applications over time">
          {charts.applicationsOverTime.length ? (
            <ApplicationsOverTimeChart data={charts.applicationsOverTime} />
          ) : (
            <ChartEmpty message="No application history yet." />
          )}
        </ChartCard>

        <ChartCard title="Interviews per week">
          {charts.interviewsPerWeek.length ? (
            <InterviewsPerWeekChart data={charts.interviewsPerWeek} />
          ) : (
            <ChartEmpty message="No interviews scheduled yet." />
          )}
        </ChartCard>

        <ChartCard title="Applications by source">
          {charts.applicationsBySource.length ? (
            <SourcePieChart data={charts.applicationsBySource} />
          ) : (
            <ChartEmpty message="No source data yet." />
          )}
        </ChartCard>
      </section>

      {/* Recent activity */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
          Recent activity
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Latest applications */}
          <ActivityCard
            title="Latest applications"
            icon={FileText}
            items={dashboard.recentApplications}
            keyFor={(app) => app.id}
            action={
              <Link
                to="/applications"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
            emptyIcon={FileText}
            emptyTitle="No applications yet"
            emptyMessage="Add your first application to start tracking your search."
            renderItem={(app) => (
              <Link
                to={`/applications/${app.id}`}
                className="group flex items-center justify-between gap-3 rounded-lg -mx-2 px-2 py-1 transition-colors hover:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-100 group-hover:text-white">
                    {app.jobTitle}
                  </p>
                  <p className="truncate text-xs text-slate-400">{app.companyName}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <StatusBadge status={app.status} />
                  <span className="text-[11px] text-slate-500">
                    {formatDate(app.appliedDate || app.createdAt)}
                  </span>
                </div>
              </Link>
            )}
          />

          {/* Upcoming interviews */}
          <ActivityCard
            title="Upcoming interviews"
            icon={CalendarClock}
            items={dashboard.upcomingInterviews}
            keyFor={(iv) => iv.id}
            action={
              <Link
                to="/interviews"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
            emptyIcon={Clock}
            emptyTitle="No upcoming interviews"
            emptyMessage="Scheduled interviews will appear here."
            renderItem={(iv) => {
              const app = iv.application;
              const body = (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">
                      {prettyEnum(iv.type)}
                      {app ? (
                        <span className="font-normal text-slate-400"> · {app.companyName}</span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {app ? app.jobTitle : 'Interview'}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="text-xs font-medium text-slate-200">
                      {formatDateTime(iv.scheduledAt)}
                    </span>
                    <span className="text-[11px] text-indigo-400">{fromNow(iv.scheduledAt)}</span>
                  </div>
                </div>
              );
              return app ? (
                <Link
                  to={`/applications/${app.id}`}
                  className="block rounded-lg -mx-2 px-2 py-1 transition-colors hover:bg-slate-800/40"
                >
                  {body}
                </Link>
              ) : (
                <div className="px-0 py-1">{body}</div>
              );
            }}
          />

          {/* Pending follow-ups */}
          <ActivityCard
            title="Pending follow-ups"
            icon={BellRing}
            items={dashboard.pendingFollowUps}
            keyFor={(app) => app.id}
            action={
              <Link
                to="/applications"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
            emptyIcon={BellRing}
            emptyTitle="No follow-ups due"
            emptyMessage="Applications with a follow-up date will show up here."
            renderItem={(app) => (
              <Link
                to={`/applications/${app.id}`}
                className="group flex items-center justify-between gap-3 rounded-lg -mx-2 px-2 py-1 transition-colors hover:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-100 group-hover:text-white">
                    {app.jobTitle}
                  </p>
                  <p className="truncate text-xs text-slate-400">{app.companyName}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDate(app.nextFollowUpDate)}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {fromNow(app.nextFollowUpDate)}
                  </span>
                </div>
              </Link>
            )}
          />

          {/* Recent notes */}
          <ActivityCard
            title="Recent notes"
            icon={StickyNote}
            items={dashboard.recentNotes}
            keyFor={(note) => note.id}
            action={
              <Link
                to="/notes"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
            emptyIcon={StickyNote}
            emptyTitle="No notes yet"
            emptyMessage="Notes you capture will appear here."
            renderItem={(note) => {
              const linkTo = note.applicationId
                ? `/applications/${note.applicationId}`
                : '/notes';
              return (
                <Link
                  to={linkTo}
                  className="group block rounded-lg -mx-2 px-2 py-1 transition-colors hover:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium text-slate-100 group-hover:text-white">
                      {note.title}
                    </p>
                    <span className="shrink-0 text-[11px] text-slate-500">
                      {fromNow(note.createdAt)}
                    </span>
                  </div>
                  {note.content ? (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{note.content}</p>
                  ) : null}
                  {note.application ? (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Building2 className="h-3 w-3" />
                      {note.application.companyName}
                    </p>
                  ) : null}
                </Link>
              );
            }}
          />
        </div>
      </section>
    </div>
  );
}

// Inline empty placeholder used inside a ChartCard when there's no data.
function ChartEmpty({ message }) {
  return (
    <div className="flex h-[260px] items-center justify-center">
      <EmptyState icon={TrendingUp} title="Nothing to show yet" message={message} />
    </div>
  );
}

export default Dashboard;
