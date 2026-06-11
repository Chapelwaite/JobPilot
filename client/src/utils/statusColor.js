// Badge color names per CONTRACTS §9.
// Allowed colors: gray | blue | purple | yellow | orange | green | red | indigo

const STATUS_COLORS = {
  SAVED: 'gray',
  APPLIED: 'blue',
  SCREENING: 'purple',
  INTERVIEW: 'yellow',
  TECHNICAL_TEST: 'orange',
  OFFER: 'green',
  REJECTED: 'red',
  WITHDRAWN: 'gray',
};

const PRIORITY_COLORS = {
  LOW: 'green',
  MEDIUM: 'yellow',
  HIGH: 'red',
};

const RESULT_COLORS = {
  PENDING: 'gray',
  PASSED: 'green',
  FAILED: 'red',
  CANCELLED: 'gray',
};

export function statusColor(status) {
  return STATUS_COLORS[status] || 'gray';
}

export function priorityColor(priority) {
  return PRIORITY_COLORS[priority] || 'gray';
}

export function resultColor(result) {
  return RESULT_COLORS[result] || 'gray';
}

// Turn SNAKE_CASE / snake_case into Title Case words.
// "TECHNICAL_TEST" -> "Technical Test", "FULL_TIME" -> "Full Time".
export function prettyEnum(value) {
  if (value === null || value === undefined || value === '') return '';
  return String(value)
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
