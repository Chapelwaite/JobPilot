import { Loader2 } from 'lucide-react';

const variantMap = {
  primary:
    'bg-indigo-600 hover:bg-indigo-500 text-white border border-transparent focus-visible:ring-indigo-500',
  secondary:
    'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 focus-visible:ring-slate-500',
  ghost:
    'bg-transparent hover:bg-slate-800/70 text-slate-300 border border-transparent focus-visible:ring-slate-500',
  danger:
    'bg-red-600 hover:bg-red-500 text-white border border-transparent focus-visible:ring-red-500',
  success:
    'bg-green-600 hover:bg-green-500 text-white border border-transparent focus-visible:ring-green-500',
  outline:
    'bg-transparent hover:bg-slate-800/70 text-slate-200 border border-slate-700 focus-visible:ring-indigo-500',
};

const sizeMap = {
  sm: 'text-xs px-3 py-1.5 gap-1.5',
  md: 'text-sm px-4 py-2 gap-2',
  lg: 'text-base px-5 py-2.5 gap-2',
};

function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled,
  className = '',
  ...rest
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:opacity-50 disabled:cursor-not-allowed ${
        variantMap[variant] || variantMap.primary
      } ${sizeMap[size] || sizeMap.md} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

export default Button;
