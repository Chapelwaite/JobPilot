import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { formatDate } from '../../utils/formatDate.js';
import {
  GRID_STROKE,
  AXIS_STROKE,
  AXIS_TICK,
  COLORS,
  tooltipContentStyle,
  tooltipItemStyle,
  tooltipLabelStyle,
} from './chartTheme.js';

// Applications over time — AreaChart with a soft indigo gradient fill.
function ApplicationsOverTimeChart({ data = [], height = 260 }) {
  const rows = data.map((d) => ({
    date: d.date,
    label: formatDate(d.date),
    count: d.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={rows} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="appsOverTimeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={COLORS.indigo} stopOpacity={0.45} />
            <stop offset="100%" stopColor={COLORS.indigo} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
        <XAxis
          dataKey="label"
          stroke={AXIS_STROKE}
          tick={{ fill: AXIS_TICK, fontSize: 11 }}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis
          allowDecimals={false}
          stroke={AXIS_STROKE}
          tick={{ fill: AXIS_TICK, fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={tooltipContentStyle}
          itemStyle={tooltipItemStyle}
          labelStyle={tooltipLabelStyle}
        />
        <Area
          type="monotone"
          dataKey="count"
          name="Applications"
          stroke={COLORS.indigo}
          strokeWidth={2}
          fill="url(#appsOverTimeFill)"
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default ApplicationsOverTimeChart;
