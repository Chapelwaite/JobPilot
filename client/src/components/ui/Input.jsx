function Input({ label, error, className = '', id, ...rest }) {
  const inputId = id || rest.name;
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={inputId} className="label-base">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={`input-base w-full ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
        {...rest}
      />
      {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : null}
    </div>
  );
}

export default Input;
