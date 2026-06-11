import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { prettyEnum } from '../../utils/statusColor.js';
import {
  GRID_STROKE,
  AXIS_STROKE,
  AXIS_TICK,
  STATUS_HEX,
  COLORS,
  tooltipContentStyle,
  tooltipItemStyle,
  tooltipLabelStyle,
  tooltipCursor,
} from './chartTheme.js';

// Applications by status — vertical BarChart, one bar per status colored
// to match the status badge palette.
function StatusBarChart({ data = [], height = 260 }) {
  const rows = data.map((d) => ({
    status: d.status,
    label: prettyEnum(d.status),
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
          interval={0}
          angle={-20}
          textAnchor="end"
          height={56}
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
        <Bar dataKey="count" name="Applications" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {rows.map((row) => (
            <Cell key={row.status} fill={STATUS_HEX[row.status] || COLORS.indigo} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export default StatusBarChart;
