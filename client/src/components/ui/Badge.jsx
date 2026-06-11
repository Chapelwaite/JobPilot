const colorMap = {
  gray: 'bg-slate-500/15 text-slate-300 border border-slate-500/30',
  blue: 'bg-blue-500/15 text-blue-400 border border-blue-500/30',
  purple: 'bg-purple-500/15 text-purple-400 border border-purple-500/30',
  yellow: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30',
  orange: 'bg-orange-500/15 text-orange-400 border border-orange-500/30',
  green: 'bg-green-500/15 text-green-400 border border-green-500/30',
  red: 'bg-red-500/15 text-red-400 border border-red-500/30',
  indigo: 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30',
};

function Badge({ children, color = 'gray', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        colorMap[color] || colorMap.gray
      } ${className}`}
    >
      {children}
    </span>
  );
}

export default Badge;
