import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { prettyEnum } from '../../utils/statusColor.js';
import {
  PIE_PALETTE,
  tooltipContentStyle,
  tooltipItemStyle,
  tooltipLabelStyle,
} from './chartTheme.js';

// Applications by source — donut PieChart with a dark legend.
function SourcePieChart({ data = [], height = 260 }) {
  const rows = data.map((d) => ({
    source: d.source,
    label: prettyEnum(d.source),
    count: d.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={rows}
          dataKey="count"
          nameKey="label"
          cx="50%"
          cy="50%"
          innerRadius={56}
          outerRadius={88}
          paddingAngle={2}
          stroke="#0f172a"
          strokeWidth={2}
        >
          {rows.map((row, index) => (
            <Cell key={row.source} fill={PIE_PALETTE[index % PIE_PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={tooltipContentStyle}
          itemStyle={tooltipItemStyle}
          labelStyle={tooltipLabelStyle}
        />
        <Legend
          verticalAlign="bottom"
          height={36}
          iconType="circle"
          wrapperStyle={{ fontSize: '0.75rem', color: '#94a3b8' }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export default SourcePieChart;
