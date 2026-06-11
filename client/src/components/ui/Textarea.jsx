function Textarea({ label, error, rows = 4, className = '', id, ...rest }) {
  const textareaId = id || rest.name;
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={textareaId} className="label-base">
          {label}
        </label>
      ) : null}
      <textarea
        id={textareaId}
        rows={rows}
        className={`input-base w-full resize-y ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
        {...rest}
      />
      {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : null}
    </div>
  );
}

export default Textarea;
