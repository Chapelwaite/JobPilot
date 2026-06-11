const DASH = '—';

// Symbol map per contract: USD -> '$', others use their code as the prefix.
const SYMBOLS = {
  USD: '$',
  EUR: 'EUR ',
  GBP: 'GBP ',
  GEL: 'GEL ',
};

function isPresent(v) {
  return v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v));
}

// Compact a number: 60000 -> "60k", 1500 -> "1.5k", 950 -> "950".
function compact(n) {
  const num = Number(n);
  if (Math.abs(num) >= 1000) {
    const k = num / 1000;
    const rounded = Math.round(k * 10) / 10;
    return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded}k`;
  }
  return `${num}`;
}

// formatCurrency(min, max, currency) ->
//   "$60k – $90k" | "$60k+" | "up to $90k" | "—"
export function formatCurrency(min, max, currency = 'USD') {
  const sym = SYMBOLS[currency] || `${currency} `;
  const hasMin = isPresent(min);
  const hasMax = isPresent(max);

  const fmt = (v) => `${sym}${compact(v)}`;

  if (!hasMin && !hasMax) return DASH;
  if (hasMin && hasMax) return `${fmt(min)} – ${fmt(max)}`;
  if (hasMin) return `${fmt(min)}+`;
  return `up to ${fmt(max)}`;
}

export default formatCurrency;
