import { Building2, CalendarDays, BellRing, Radio } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge.jsx';
import { formatDate } from '../../utils/formatDate.js';
import { prettyEnum } from '../../utils/statusColor.js';

// Compact application card used by the Kanban board.
// props: { application, onClick, footer }
function ApplicationCard({ application, onClick, footer }) {
  if (!application) return null;

  const clickable = typeof onClick === 'function';

  return (
    <div
      className={`card border-slate-800 bg-slate-900/80 p-3.5 transition-colors ${
        clickable ? 'cursor-pointer hover:border-slate-700 hover:bg-slate-800/60' : ''
      }`}
      onClick={clickable ? () => onClick(application) : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick(application);
              }
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold leading-snug text-slate-100 line-clamp-2">
          {application.jobTitle}
        </h4>
        <StatusBadge status={application.status} />
      </div>

      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
        <Building2 className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{application.companyName || '—'}</span>
      </div>

      <div className="mt-3 space-y-1.5 text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <Radio className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span className="truncate">{prettyEnum(application.source) || '—'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>Applied {formatDate(application.appliedDate)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <BellRing className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>Follow-up {formatDate(application.nextFollowUpDate)}</span>
        </div>
      </div>

      {footer ? <div className="mt-3 border-t border-slate-800 pt-3">{footer}</div> : null}
    </div>
  );
}

export default ApplicationCard;
