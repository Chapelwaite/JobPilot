function ChartCard({ title, action, children, className = '' }) {
  return (
    <div className={`card p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-4">
        {title ? <h3 className="text-sm font-semibold text-slate-200">{title}</h3> : <span />}
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="w-full">{children}</div>
    </div>
  );
}

export default ChartCard;
