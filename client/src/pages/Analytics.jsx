import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  Activity,
  TrendingUp,
  Trophy,
  XCircle,
  Clock,
  BarChart3,
  AlertTriangle,
  Building2,
} from 'lucide-react';
import StatCard from '../components/ui/StatCard.jsx';
import ChartCard from '../components/ui/ChartCard.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import Button from '../components/ui/Button.jsx';
import StatusBarChart from '../components/charts/StatusBarChart.jsx';
import ApplicationsOverTimeChart from '../components/charts/ApplicationsOverTimeChart.jsx';
import {
  PIE_PALETTE,
  GRID_STROKE,
  AXIS_STROKE,
  AXIS_TICK,
  COLORS,
  tooltipContentStyle,
  tooltipItemStyle,
  tooltipLabelStyle,
  tooltipCursor,
} from '../components/charts/chartTheme.js';
import { getInsights, getCharts } from '../api/analyticsApi.js';
import { prettyEnum } from '../utils/statusColor.js';

const CHART_HEIGHT = 280;

// True when a chart series has at least one non-zero data point.
function hasData(rows) {
  return Array.isArray(rows) && rows.some((r) => Number(r?.count) > 0);
}

// Small wrapper so each chart shows a friendly empty message when there's no data.
function ChartBody({ filled, height, emptyMessage, children }) {
  if (!filled) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No data yet"
        message={emptyMessage}
      />
    );
  }
  return <div style={{ height }}>{children}</div>;
}

function Analytics() {
  const [insights, setInsights] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [insightsData, chartsData] = await Promise.all([getInsights(), getCharts()]);
      setInsights(insightsData);
      setCharts(chartsData);
    } catch (err) {
      setError(
        err?.response?.data?.message || 'We could not load your analytics. Please try again.'
      );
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
        <LoadingSpinner size="lg" label="Loading analytics…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md py-16">
        <EmptyState
          icon={AlertTriangle}
          title="Something went wrong"
          message={error}
          action={<Button onClick={load}>Try again</Button>}
        />
      </div>
    );
  }

  // Prefer the richer chart series from /charts; fall back to whatever /insights
  // echoes back so the page still renders if one source is sparse.
  const byStatus =
    hasData(charts?.applicationsByStatus) ? charts.applicationsByStatus : insights?.applicationsByStatus || [];
  const bySource =
    hasData(charts?.applicationsBySource) ? charts.applicationsBySource : insights?.applicationsBySource || [];
  const overTime =
    hasData(charts?.applicationsOverTime) ? charts.applicationsOverTime : insights?.applicationsOverTime || [];
  const topCompanies = insights?.topCompanies || [];

  const sourceRows = (bySource || []).map((d) => ({
    name: prettyEnum(d.source),
    value: Number(d.count) || 0,
  }));

  const companyRows = (topCompanies || []).map((c) => ({
    name: c.name,
    count: Number(c.count) || 0,
  }));

  const metrics = [
    {
      icon: Activity,
      label: 'Response rate',
      value: `${insights?.responseRate ?? 0}%`,
      helper: 'Applications that moved past “Applied”',
      accent: 'indigo',
    },
    {
      icon: TrendingUp,
      label: 'Interview conversion rate',
      value: `${insights?.interviewConversionRate ?? 0}%`,
      helper: 'Reached interview, technical test or offer',
      accent: 'violet',
    },
    {
      icon: Trophy,
      label: 'Offer rate',
      value: `${insights?.offerRate ?? 0}%`,
      helper: 'Applications that ended in an offer',
      accent: 'green',
    },
    {
      icon: XCircle,
      label: 'Rejection rate',
      value: `${insights?.rejectionRate ?? 0}%`,
      helper: 'Applications marked as rejected',
      accent: 'red',
    },
    {
      icon: Clock,
      label: 'Avg time to interview',
      value:
        insights?.avgTimeToInterviewDays != null
          ? `${insights.avgTimeToInterviewDays} ${insights.avgTimeToInterviewDays === 1 ? 'day' : 'days'}`
          : '—',
      helper: 'From applied date to first interview',
      accent: 'blue',
    },
  ];

  const maxCompanyCount = companyRows.reduce((max, c) => Math.max(max, c.count), 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight text-slate-100">Analytics</h1>
        <p className="mt-1 text-sm text-slate-400">
          Conversion metrics and trends across your job search.
        </p>
      </header>

      {/* Metric cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((m) => (
          <StatCard
            key={m.label}
            icon={m.icon}
            label={m.label}
            value={m.value}
            helper={m.helper}
            accent={m.accent}
          />
        ))}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Applications by status">
          <ChartBody
            filled={hasData(byStatus)}
            height={CHART_HEIGHT}
            emptyMessage="Add a few applications to see how they break down by stage."
          >
            <StatusBarChart data={byStatus} height={CHART_HEIGHT} />
          </ChartBody>
        </ChartCard>

        <ChartCard title="Applications by source">
          <ChartBody
            filled={sourceRows.some((r) => r.value > 0)}
            height={CHART_HEIGHT}
            emptyMessage="Record where you found roles to see your top sources."
          >
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <PieChart>
                <Pie
                  data={sourceRows}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={96}
                  paddingAngle={2}
                  stroke="none"
                >
                  {sourceRows.map((row, i) => (
                    <Cell key={row.name} fill={PIE_PALETTE[i % PIE_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipContentStyle}
                  itemStyle={tooltipItemStyle}
                  labelStyle={tooltipLabelStyle}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: '0.8125rem', color: AXIS_TICK }}
                />
              </PieChart>
            </ResponsiveContainer>
          </ChartBody>
        </ChartCard>

        <ChartCard title="Applications over time">
          <ChartBody
            filled={hasData(overTime)}
            height={CHART_HEIGHT}
            emptyMessage="Your application volume will chart here over time."
          >
            <ApplicationsOverTimeChart data={overTime} height={CHART_HEIGHT} />
          </ChartBody>
        </ChartCard>

        <ChartCard title="Top companies by applications">
          {companyRows.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No companies yet"
              message="Companies you apply to most will be ranked here."
            />
          ) : (
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <BarChart
                layout="vertical"
                data={companyRows}
                margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  stroke={AXIS_STROKE}
                  tick={{ fill: AXIS_TICK, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, maxCompanyCount || 1]}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  stroke={AXIS_STROKE}
                  tick={{ fill: AXIS_TICK, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={tooltipCursor}
                  contentStyle={tooltipContentStyle}
                  itemStyle={tooltipItemStyle}
                  labelStyle={tooltipLabelStyle}
                />
                <Bar
                  dataKey="count"
                  name="Applications"
                  fill={COLORS.indigo}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </section>
    </div>
  );
}

export default Analytics;
