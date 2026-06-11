import { Inbox } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner.jsx';
import EmptyState from './EmptyState.jsx';

function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'There is no data to display.',
  onRowClick,
}) {
  if (loading) {
    return (
      <div className="card p-10">
        <LoadingSpinner label="Loading…" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="card">
        <EmptyState icon={Inbox} title={emptyTitle} message={emptyMessage} />
      </div>
    );
  }

  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-800">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400 ${
                  col.className || ''
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr
              key={row.id ?? rowIndex}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-slate-800/60 transition-colors last:border-0 ${
                onRowClick ? 'cursor-pointer hover:bg-slate-800/40' : ''
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 align-middle text-slate-200 ${col.className || ''}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
