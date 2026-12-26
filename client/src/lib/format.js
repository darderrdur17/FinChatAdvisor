/** Formatting helpers shared by pages. Pure functions, covered by unit tests. */

export function formatCurrency(value, { cents = false, sign = false } = {}) {
  const number = Number(value) || 0;
  const absolute = Math.abs(number);
  const useCents = cents || !Number.isInteger(absolute);
  const formatted = absolute.toLocaleString('en-US', {
    minimumFractionDigits: useCents ? 2 : 0,
    maximumFractionDigits: useCents ? 2 : 0,
  });
  const prefix = number < 0 ? '-' : sign && number > 0 ? '+' : '';
  return `${prefix}$${formatted}`;
}

export function formatPercent(value, { sign = false, decimals = 0 } = {}) {
  const number = Number(value) || 0;
  const prefix = sign && number > 0 ? '+' : '';
  return `${prefix}${number.toFixed(decimals)}%`;
}

export function formatSignedCurrency(value) {
  return formatCurrency(value, { sign: true });
}

export function formatDate(iso, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', options);
}

/** '2026-12' -> 'Dec' */
export function formatMonth(key) {
  const [year, month] = String(key || '')
    .split('-')
    .map(Number);
  if (!year || !month) return String(key || '');
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', {
    month: 'short',
    timeZone: 'UTC',
  });
}

export function formatTime(date) {
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso, now = Date.now()) {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const diff = Math.max(0, now - time);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

export function formatCompact(value) {
  const number = Number(value) || 0;
  if (Math.abs(number) >= 1_000_000_000) return `${(number / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(number) >= 1_000_000) return `${(number / 1_000_000).toFixed(1)}M`;
  if (Math.abs(number) >= 1_000) return `${(number / 1_000).toFixed(1)}K`;
  return String(number);
}

export function capitalize(text) {
  const value = String(text || '');
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
}
