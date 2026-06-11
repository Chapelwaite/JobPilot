import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

const typeMap = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-green-400',
    border: 'border-green-500/30',
  },
  error: {
    icon: XCircle,
    iconClass: 'text-red-400',
    border: 'border-red-500/30',
  },
  info: {
    icon: Info,
    iconClass: 'text-indigo-400',
    border: 'border-indigo-500/30',
  },
};

function Toast({ type = 'info', message, onClose }) {
  const config = typeMap[type] || typeMap.info;
  const Icon = config.icon;

  return (
    <div
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-slate-900 px-4 py-3 shadow-lg ${config.border}`}
      role="alert"
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconClass}`} />
      <p className="flex-1 text-sm text-slate-200">{message}</p>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-md p-0.5 text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export default Toast;
