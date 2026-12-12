export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

/** history key from a name: lowercase, drop (...) parts, keep letters/numbers (Thai included) */
export const slug = (name: string) =>
  name
    .replace(/\(.*?\)/g, ' ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || uid()

export const todayStr = (d = new Date()) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const fmtDate = (s: string) =>
  parseDate(s).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })

export const fmtDateLong = (s: string) =>
  parseDate(s).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' })

export const daysAgo = (s: string) => {
  const diff = parseDate(todayStr()).getTime() - parseDate(s).getTime()
  return Math.round(diff / 86400000)
}

export const fmtSec = (sec: number) => {
  const s = Math.max(0, Math.round(sec))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export const fmtNum = (n: number | null | undefined) =>
  n == null ? '–' : Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  // iOS Safari
  (navigator as unknown as { standalone?: boolean }).standalone === true

export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
