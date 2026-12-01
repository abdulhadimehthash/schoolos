export function toPaise(rupees: number | string): number {
  const num = typeof rupees === 'string' ? parseFloat(rupees) : rupees;
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromPaise(paise: number): number {
  return paise / 100;
}

export function formatINR(paise: number, options?: { decimals?: boolean; showSign?: boolean }): string {
  const decimals = options?.decimals ?? true;
  const showSign = options?.showSign ?? false;
  const isNegative = paise < 0;
  const absRupees = Math.abs(paise) / 100;

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(absRupees);

  const prefix = isNegative ? '−₹' : showSign && paise > 0 ? '+₹' : '₹';
  return `${prefix}${formatted}`;
}

export function formatINRCompact(paise: number): string {
  const isWhole = Math.abs(paise) % 100 === 0;
  return formatINR(paise, { decimals: !isWhole });
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateLabel(isoDate: string): string {
  if (!isoDate) return '';
  const today = todayISO();
  if (isoDate === today) return 'Today';

  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return isoDate;

  const t = new Date(today + 'T00:00:00');
  const diffDays = Math.round((t.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return 'Yesterday';

  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function isSameMonth(isoDate: string, refDate = todayISO()): boolean {
  return isoDate.slice(0, 7) === refDate.slice(0, 7);
}

export function isWithinDays(isoDate: string, days: number, refDate = todayISO()): boolean {
  const d = new Date(isoDate + 'T00:00:00').getTime();
  const r = new Date(refDate + 'T00:00:00').getTime();
  if (Number.isNaN(d) || Number.isNaN(r)) return false;
  const diff = (r - d) / (1000 * 60 * 60 * 24);
  return diff >= 0 && diff < days;
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
