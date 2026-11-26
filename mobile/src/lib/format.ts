const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** YYYY-MM-DD for a local Date. */
export function toISODate(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Parse YYYY-MM-DD as a LOCAL date (new Date('2026-01-02') would be UTC midnight). */
export function fromISODate(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export const todayISO = () => toISODate(new Date());

export function formatDate(input: string | Date, opts: { weekday?: boolean; year?: boolean } = {}) {
  const d = typeof input === 'string' ? (/^\d{4}-\d{2}-\d{2}$/.test(input) ? fromISODate(input) : new Date(input)) : input;
  const parts = [`${d.getDate()} ${MONTHS[d.getMonth()]}`];
  if (opts.year !== false && d.getFullYear() !== new Date().getFullYear()) parts[0] += ` ${d.getFullYear()}`;
  else if (opts.year) parts[0] += ` ${d.getFullYear()}`;
  return opts.weekday ? `${DAYS[d.getDay()]}, ${parts[0]}` : parts[0];
}

export function relativeDay(iso: string) {
  const t = todayISO();
  if (iso === t) return 'Today';
  if (iso === toISODate(addDays(new Date(), 1))) return 'Tomorrow';
  if (iso === toISODate(addDays(new Date(), -1))) return 'Yesterday';
  return formatDate(iso, { weekday: true });
}

export function formatDateTime(input: string) {
  const d = new Date(input);
  return `${formatDate(d)} · ${formatTime(`${d.getHours()}:${d.getMinutes()}`)}`;
}

/** "14:30" -> "2:30 PM" */
export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function timeAgo(input: string) {
  const diff = (Date.now() - new Date(input).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(input);
}

export function formatMoney(amount: number, currency = 'USD') {
  try {
    const digits = amount % 1 ? 2 : 0; // $2,450 but $6.50
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function compactMoney(amount: number) {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}k`;
  return formatMoney(amount);
}

export const dayShort = (d: Date) => DAYS[d.getDay()];
export const monthShort = (d: Date) => MONTHS[d.getMonth()];

export function initials(name: string) {
  return name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const hhmm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
