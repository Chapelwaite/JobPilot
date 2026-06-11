import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ApplicationCard from '../applications/ApplicationCard.jsx';
import { KANBAN_COLUMNS } from '../../utils/constants.js';

// props: { applications, onMove(id, newStatus) }
// Renders KANBAN_COLUMNS as horizontally-scrollable columns. Each column lists
// ApplicationCards for that status with a count badge. Each card has left/right
// move controls (calling onMove) and a body click that navigates to details.
function KanbanBoard({ applications = [], onMove }) {
  const navigate = useNavigate();

  // Group applications by status; statuses outside KANBAN_COLUMNS are ignored
  // (e.g. WITHDRAWN), which matches the board's intentional 7-column layout.
  const grouped = KANBAN_COLUMNS.reduce((acc, col) => {
    acc[col.key] = [];
    return acc;
  }, {});

  applications.forEach((app) => {
    if (grouped[app.status]) grouped[app.status].push(app);
  });

  const columnKeys = KANBAN_COLUMNS.map((c) => c.key);

  const moveBy = (app, delta) => {
    const index = columnKeys.indexOf(app.status);
    if (index === -1) return;
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= columnKeys.length) return;
    onMove?.(app.id, columnKeys[nextIndex]);
  };

  const openDetails = (app) => navigate(`/applications/${app.id}`);

  return (
    <div className="scrollbar-thin -mx-1 flex gap-4 overflow-x-auto px-1 pb-4">
      {KANBAN_COLUMNS.map((col, colIndex) => {
        const items = grouped[col.key];
        const canMoveLeft = colIndex > 0;
        const canMoveRight = colIndex < KANBAN_COLUMNS.length - 1;

        return (
          <div
            key={col.key}
            className="flex w-72 shrink-0 flex-col rounded-xl border border-slate-800 bg-slate-900/40"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
              <span className="text-sm font-semibold text-slate-200">{col.label}</span>
              <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
                {items.length}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              {items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-800 px-3 py-6 text-center text-xs text-slate-500">
                  No applications
                </p>
              ) : (
                items.map((app) => (
                  <ApplicationCard
                    key={app.id}
                    application={app}
                    onClick={openDetails}
                    footer={
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          disabled={!canMoveLeft}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveBy(app, -1);
                          }}
                          title="Move to previous stage"
                          aria-label="Move to previous stage"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 text-slate-300 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="text-[11px] uppercase tracking-wide text-slate-500">
                          Move
                        </span>
                        <button
                          type="button"
                          disabled={!canMoveRight}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveBy(app, 1);
                          }}
                          title="Move to next stage"
                          aria-label="Move to next stage"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-700 text-slate-300 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    }
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default KanbanBoard;
