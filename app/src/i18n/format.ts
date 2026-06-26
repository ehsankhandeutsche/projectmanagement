import type { TFunction } from 'i18next'
import i18n from './index'

const BCP47: Record<string, string> = { en: 'en-US', de: 'de-DE', uk: 'uk-UA', ru: 'ru-RU' }

export function bcp47(lng: string = i18n.language): string {
  return BCP47[(lng || 'en').split('-')[0]] ?? 'en-US'
}

function parseDateOnly(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

/** Backend timestamps are UTC "YYYY-MM-DD HH:MM:SS" or date-only "YYYY-MM-DD". */
function toDate(s: string): Date {
  return s.length <= 10 ? parseDateOnly(s) : new Date(s.replace(' ', 'T') + 'Z')
}

/** "Jun 28" / "28. Juni" / "28 черв." / "28 июн." */
export function shortDate(iso?: string | null, lng?: string): string {
  if (!iso) return ''
  return new Intl.DateTimeFormat(bcp47(lng), { month: 'short', day: 'numeric' }).format(toDate(iso))
}

/** "Sep 30, 2025" localized. */
export function longDate(iso?: string | null, lng?: string): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(bcp47(lng), { year: 'numeric', month: 'short', day: 'numeric' }).format(toDate(iso))
}

/** Localized relative time, e.g. "5 minutes ago" / "vor 5 Minuten" / "5 хвилин тому". */
export function relativeTime(iso?: string | null, lng?: string): string {
  if (!iso) return ''
  const date = toDate(iso)
  const diffSec = (date.getTime() - Date.now()) / 1000
  const rtf = new Intl.RelativeTimeFormat(bcp47(lng), { numeric: 'auto' })
  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(Math.round(diffSec), 'second')
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 2592000) return rtf.format(Math.round(diffSec / 86400), 'day')
  return rtf.format(Math.round(diffSec / 2592000), 'month')
}

/** Long weekday + month/day for the dashboard greeting. */
export function greetingDate(lng?: string): string {
  return new Intl.DateTimeFormat(bcp47(lng), { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
}

/** "Today" / "Tomorrow" / short date, with an optional "· Urgent" suffix. */
export function dueMeta(due: string | null, urgent: boolean, t: TFunction, lng?: string): string {
  if (!due) return t('time.noDueDate')
  const target = parseDateOnly(due)
  const today = new Date()
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)

  let label: string
  if (sameDay(target, today)) label = t('time.today')
  else if (sameDay(target, tomorrow)) label = t('time.tomorrow')
  else label = shortDate(due, lng)

  return urgent ? t('time.urgent', { label }) : label
}
