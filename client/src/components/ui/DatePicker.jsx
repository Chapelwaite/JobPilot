import { toInputDate } from '../../utils/formatDate.js';

function DatePicker({ label, value, onChange, name, error, className = '', id, ...rest }) {
  const inputId = id || name;
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={inputId} className="label-base">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        name={name}
        type="date"
        value={toInputDate(value)}
        onChange={onChange}
        className={`input-base w-full ${error ? 'border-red-500 focus:ring-red-500' : ''}`}
        {...rest}
      />
      {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : null}
    </div>
  );
}

export default DatePicker;
