const DASH = '—';

function parse(value) {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// 'Mon DD, YYYY' (e.g. "Jun 11, 2026") or '—'
export function formatDate(value) {
  const d = parse(value);
  if (!d) return DASH;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

// 'Mon DD, YYYY, HH:MM AM/PM' or '—'
export function formatDateTime(value) {
  const d = parse(value);
  if (!d) return DASH;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// Relative time, e.g. "3 days ago", "in 2 hours", "just now", or '—'
export function fromNow(value) {
  const d = parse(value);
  if (!d) return DASH;

  const diffMs = d.getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const sec = Math.round(absMs / 1000);
  const min = Math.round(sec / 60);
  const hour = Math.round(min / 60);
  const day = Math.round(hour / 24);
  const month = Math.round(day / 30);
  const year = Math.round(day / 365);

  const past = diffMs < 0;
  const fmt = (n, unit) => {
    const plural = n === 1 ? unit : `${unit}s`;
    return past ? `${n} ${plural} ago` : `in ${n} ${plural}`;
  };

  if (sec < 45) return 'just now';
  if (min < 60) return fmt(min, 'minute');
  if (hour < 24) return fmt(hour, 'hour');
  if (day < 30) return fmt(day, 'day');
  if (month < 12) return fmt(month, 'month');
  return fmt(year, 'year');
}

// YYYY-MM-DD for <input type="date">. Invalid/null -> '' (not '—').
export function toInputDate(value) {
  const d = parse(value);
  if (!d) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
