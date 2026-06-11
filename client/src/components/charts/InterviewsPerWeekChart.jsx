import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  GRID_STROKE,
  AXIS_STROKE,
  AXIS_TICK,
  COLORS,
  tooltipContentStyle,
  tooltipItemStyle,
  tooltipLabelStyle,
  tooltipCursor,
} from './chartTheme.js';

// Turn an ISO week key like "2026-W18" into a shorter "W18 '26" label.
function shortWeek(week) {
  if (!week) return '';
  const match = /^(\d{4})-W(\d{1,2})$/.exec(String(week));
  if (!match) return String(week);
  const [, year, num] = match;
  return `W${num} '${year.slice(2)}`;
}

// Interviews per week — violet BarChart.
function InterviewsPerWeekChart({ data = [], height = 260 }) {
  const rows = data.map((d) => ({
    week: d.week,
    label: shortWeek(d.week),
    count: d.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
        <XAxis
          dataKey="label"
          stroke={AXIS_STROKE}
          tick={{ fill: AXIS_TICK, fontSize: 11 }}
          tickLine={false}
          minTickGap={12}
        />
        <YAxis
          allowDecimals={false}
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
          name="Interviews"
          fill={COLORS.violet}
          radius={[4, 4, 0, 0]}
          maxBarSize={40}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default InterviewsPerWeekChart;
