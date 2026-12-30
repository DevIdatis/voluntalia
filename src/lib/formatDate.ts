import { getLocale, getLocaleSettings, LocaleSettings, t } from '@/i18n';

export type DateFormat = 'short' | 'medium' | 'long';

const FORMAT_OPTIONS: Record<DateFormat, Intl.DateTimeFormatOptions> = {
  // Use 'numeric' for day so days < 10 don't have a leading zero (e.g. '5 jun 25')
  short: { day: 'numeric', month: 'short', year: '2-digit' },   // 5 jun 25
  medium: { day: 'numeric', month: 'short', year: 'numeric' }, // 5 jun 2025
  long: { day: 'numeric', month: 'long', year: 'numeric' },    // 5 de junio de 2025
};

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses an API date. `new Date('2026-05-04')` is midnight UTC, which is the
 * previous day in America; date-only values are read as local dates instead.
 */
export function parseDate(value: string | number | Date): Date {
  return typeof value === 'string' && DATE_ONLY.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
}

/** Today as YYYY-MM-DD in local time, as date inputs and the API expect. */
export function todayISO(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${String(now.getDate()).padStart(2, '0')}`;
}

/** The numeric formats offered in Settings, e.g. 'DD/MM/YYYY'. */
const formatNumeric = (date: Date, pattern: string): string => {
  const [year, month, day] = todayISO(date).split('-');
  return pattern.replace('YYYY', year).replace('MM', month).replace('DD', day);
};

/**
 * Safely formats a date-like value using Intl.DateTimeFormat, or the numeric
 * format the user chose in Settings.
 * Accepts Date | number | ISO string. Returns '-' for falsy/invalid values.
 */
export function formatDate(
  value: string | number | Date | null | undefined,
  opts?: { locale?: string; format?: DateFormat; dateFormat?: LocaleSettings['dateFormat'] }
): string {
  if (!value) return '-';
  const {
    locale = getLocale(),
    format = 'short',
    dateFormat = getLocaleSettings().dateFormat,
  } = opts || {};

  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return '-';
  if (dateFormat !== 'auto') return formatNumeric(date, dateFormat);

  try {
    return new Intl.DateTimeFormat(locale, FORMAT_OPTIONS[format]).format(date);
  } catch {
    // fallback
    try {
      return date.toLocaleDateString();
    } catch {
      return '-';
    }
  }
}

/** From one date to another; either may be missing. Undefined if both are. */
export function formatPeriod(start: string | null, end: string | null): string | undefined {
  if (start && end) return `${formatDate(start, { format: 'medium' })} – ${formatDate(end, { format: 'medium' })}`;
  if (start) return t('From {date}', { date: formatDate(start, { format: 'medium' }) });
  if (end) return t('Until {date}', { date: formatDate(end, { format: 'medium' }) });
  return undefined;
}

/** Date and time, for moments such as when a notification was sent. */
export function formatDateTime(value: string | number | Date | null | undefined): string {
  const date = formatDate(value, { format: 'medium' });
  if (date === '-') return date;
  return `${date}, ${parseDate(value).toLocaleTimeString(getLocale(), { timeStyle: 'short' })}`;
}

export default formatDate;
