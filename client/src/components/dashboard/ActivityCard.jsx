import EmptyState from '../ui/EmptyState.jsx';

// A small titled card that renders a list of items, or an EmptyState when empty.
// `items`     — array to render
// `renderItem`— (item) => node, one row per item
// `keyFor`    — (item, index) => key
// `emptyIcon` / `emptyTitle` / `emptyMessage` — passed to EmptyState
function ActivityCard({
  title,
  icon: Icon,
  action,
  items = [],
  renderItem,
  keyFor = (_item, index) => index,
  emptyIcon,
  emptyTitle = 'Nothing here yet',
  emptyMessage,
  className = '',
}) {
  const hasItems = Array.isArray(items) && items.length > 0;

  return (
    <div className={`card flex flex-col p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {Icon ? <Icon className="h-4 w-4 text-slate-400" /> : null}
          <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      {hasItems ? (
        <ul className="divide-y divide-slate-800/80">
          {items.map((item, index) => (
            <li key={keyFor(item, index)} className="py-3 first:pt-0 last:pb-0">
              {renderItem(item, index)}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} />
      )}
    </div>
  );
}

export default ActivityCard;
