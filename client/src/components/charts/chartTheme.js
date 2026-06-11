// Shared dark theme tokens for recharts (CONTRACTS §14).
// Grid stroke slate-800, dark tooltips, indigo/violet palette.

export const GRID_STROKE = '#1e293b'; // slate-800
export const AXIS_STROKE = '#475569'; // slate-600
export const AXIS_TICK = '#94a3b8'; // slate-400

// Style object for recharts <Tooltip contentStyle/itemStyle/labelStyle>.
export const tooltipContentStyle = {
  backgroundColor: '#0f172a', // slate-900
  border: '1px solid #1e293b', // slate-800
  borderRadius: '0.5rem',
  color: '#e2e8f0', // slate-200
  fontSize: '0.8125rem',
  boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
};

export const tooltipItemStyle = { color: '#e2e8f0' };
export const tooltipLabelStyle = { color: '#94a3b8', marginBottom: 2 };
export const tooltipCursor = { fill: 'rgba(99,102,241,0.08)' };

// Primary indigo/violet accents and a wider palette for categorical charts.
export const COLORS = {
  indigo: '#6366f1',
  violet: '#8b5cf6',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  orange: '#f97316',
  red: '#ef4444',
  purple: '#a855f7',
  slate: '#64748b',
};

// Donut/pie categorical palette (cycled when there are many slices).
export const PIE_PALETTE = [
  COLORS.indigo,
  COLORS.violet,
  COLORS.blue,
  COLORS.green,
  COLORS.orange,
  COLORS.purple,
  COLORS.yellow,
  COLORS.red,
  COLORS.slate,
];

// Application status -> hex color (mirrors badge mapping in CONTRACTS §9).
export const STATUS_HEX = {
  SAVED: COLORS.slate,
  APPLIED: COLORS.blue,
  SCREENING: COLORS.purple,
  INTERVIEW: COLORS.yellow,
  TECHNICAL_TEST: COLORS.orange,
  OFFER: COLORS.green,
  REJECTED: COLORS.red,
  WITHDRAWN: COLORS.slate,
};
