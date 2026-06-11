function Select({ label, error, options = [], placeholder, className = '', id, ...rest }) {
  const selectId = id || rest.name;
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={selectId} className="label-base">
          {label}
        </label>
      ) : null}
      <select
        id={selectId}
        className={`input-base w-full appearance-none ${
          error ? 'border-red-500 focus:ring-red-500' : ''
        }`}
        {...rest}
      >
        {placeholder ? (
          <option value="">{placeholder}</option>
        ) : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : null}
    </div>
  );
}

export default Select;
