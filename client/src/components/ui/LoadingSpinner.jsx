import { Loader2 } from 'lucide-react';

const sizeMap = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

function LoadingSpinner({ size = 'md', label, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-slate-400 ${className}`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className={`${sizeMap[size] || sizeMap.md} animate-spin text-indigo-400`} />
      {label ? <span className="text-sm text-slate-400">{label}</span> : null}
      <span className="sr-only">Loading</span>
    </div>
  );
}

export default LoadingSpinner;
