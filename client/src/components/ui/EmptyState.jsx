function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800/70 text-slate-400">
          <Icon className="h-6 w-6" />
        </div>
      ) : null}
      {title ? <h3 className="text-base font-semibold text-slate-200">{title}</h3> : null}
      {message ? <p className="mt-1 max-w-sm text-sm text-slate-400">{message}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export default EmptyState;
