import { Clock } from 'lucide-react';
import { formatDateTime, fromNow } from '../../utils/formatDate.js';

function Timeline({ events = [] }) {
  if (!events || events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
        <Clock className="mb-2 h-6 w-6 text-slate-500" />
        <p className="text-sm">No activity yet.</p>
      </div>
    );
  }

  return (
    <ol className="relative ml-2 border-l border-slate-800">
      {events.map((event, index) => (
        <li key={event.id ?? index} className="mb-6 ml-5 last:mb-0">
          <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border border-slate-950 bg-indigo-500" />
          <p className="text-sm text-slate-200">{event.message}</p>
          <time className="mt-0.5 block text-xs text-slate-500" title={formatDateTime(event.createdAt)}>
            {fromNow(event.createdAt)}
          </time>
        </li>
      ))}
    </ol>
  );
}

export default Timeline;
