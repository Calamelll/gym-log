import type { DayId, EntryLog, Exercise, Session, SetLog, Settings } from './types'
import { DAY_ORDER, unitLabel } from './types'
import { fmtNum, todayStr, uid } from './util'

export const finished = (sessions: Session[]) =>
  sessions
    .filter((s) => s.finishedAt != null)
    .sort((a, b) => (a.date === b.date ? (b.startedAt - a.startedAt) : a.date < b.date ? 1 : -1))

export function nextDay(sessions: Session[]): DayId {
  const last = finished(sessions)[0]
  if (!last) return 'UA'
  return DAY_ORDER[(DAY_ORDER.indexOf(last.day) + 1) % DAY_ORDER.length]
}

export function lastDateOfDay(sessions: Session[], day: DayId) {
  return finished(sessions).find((s) => s.day === day)?.date ?? null
}

export const doneSets = (e: EntryLog) => e.sets.filter((s) => s.done && s.reps != null)

/** Most recent finished entry for this exercise key (skipping one session id). */
export function lastEntry(sessions: Session[], key: string, skipId?: string) {
  for (const s of finished(sessions)) {
    if (s.id === skipId) continue
    const e = s.entries.find((x) => x.key === key && doneSets(x).length > 0)
    if (e) return { session: s, entry: e }
  }
  return null
}

export function historyFor(sessions: Session[], key: string) {
  const out: { session: Session; entry: EntryLog }[] = []
  for (const s of finished(sessions)) {
    const e = s.entries.find((x) => x.key === key && doneSets(x).length > 0)
    if (e) out.push({ session: s, entry: e })
  }
  return out
}

export type Suggestion =
  | { type: 'up'; weight: number; text: string }
  | { type: 'harder'; text: string }
  | { type: 'keep'; text: string }

export function suggest(ex: Exercise, last: EntryLog | undefined, settings: Settings): Suggestion | null {
  if (!last) return null
  const sets = doneSets(last)
  const hitTop = sets.length >= ex.sets && sets.every((s) => (s.reps ?? 0) >= ex.max)
  if (!hitTop) {
    const missing = ex.sets - sets.length
    return {
      type: 'keep',
      text: missing > 0 ? `น้ำหนักเดิม · ครั้งก่อนทำ ${sets.length}/${ex.sets} เซ็ต` : `น้ำหนักเดิม · ดันให้ถึง ${ex.max} ทุกเซ็ต`,
    }
  }
  if (ex.kind === 'time') return { type: 'harder', text: `ครบเพดานแล้ว → เพิ่มเป็น ${ex.max + 5} วิ หรือแบบยากขึ้น` }
  const w = Math.max(...sets.map((s) => s.weight ?? 0))
  if (ex.step <= 0) return { type: 'harder', text: 'ครบเพดานแล้ว → เปลี่ยนเป็นแบบยากขึ้น หรือลงช้า 3 วิ' }
  const next = Math.round((w + ex.step) * 100) / 100
  if (ex.unit === 'lbs' && next > settings.maxDbLbs) {
    return { type: 'harder', text: `ดัมเบลเต็ม ${settings.maxDbLbs} lbs แล้ว → ลงช้า 3 วิ / ค้าง 1 วิ` }
  }
  const label = ex.unit === 'bw' ? `ถ่วง +${fmtNum(next)} kg` : `${fmtNum(next)} ${unitLabel(ex.unit)}`
  return { type: 'up', weight: next, text: `ครบเพดาน → เพิ่มเป็น ${label}` }
}

/** Sets for a new session, prefilled from last time (and the suggested new weight). */
export function prefill(ex: Exercise, last: EntryLog | undefined, sug: Suggestion | null): SetLog[] {
  const prev = last ? doneSets(last) : []
  return Array.from({ length: ex.sets }, (_, i) => {
    const p = prev[i] ?? prev[prev.length - 1]
    if (sug?.type === 'up') return { weight: sug.weight, reps: ex.min, done: false }
    return {
      weight: p?.weight ?? (ex.unit === 'bw' ? 0 : null),
      reps: p?.reps ?? ex.min,
      done: false,
    }
  })
}

export function newSession(
  day: DayId,
  exercises: Exercise[],
  cardioName: string | null,
  sessions: Session[],
  settings: Settings,
): Session {
  const list = exercises.filter((e) => e.day === day).sort((a, b) => a.order - b.order)
  return {
    id: uid(),
    date: todayStr(),
    day,
    startedAt: Date.now(),
    finishedAt: null,
    entries: list.map((ex) => {
      const last = lastEntry(sessions, ex.key)?.entry
      return {
        key: ex.key,
        name: ex.name,
        kind: ex.kind,
        unit: ex.unit,
        sets: prefill(ex, last, suggest(ex, last, settings)),
      }
    }),
    cardio: cardioName ? { name: cardioName, minutes: null, note: '' } : null,
    warmup: [],
  }
}

export function summarizeSets(e: EntryLog) {
  const sets = doneSets(e)
  if (!sets.length) return 'ยังไม่ได้ทำ'
  const ws = [...new Set(sets.map((s) => s.weight ?? 0))]
  const reps = sets.map((s) => s.reps).join(' ')
  const suffix = e.kind === 'time' ? ' วิ' : ''
  if (e.unit === 'bw' || ws.every((w) => !w)) {
    const add = ws.filter((w) => w > 0)
    return `${add.length ? `+${add.map(fmtNum).join('/')} kg` : 'BW'} × ${reps}${suffix}`
  }
  if (ws.length === 1) return `${fmtNum(ws[0])} ${unitLabel(e.unit)} × ${reps}`
  return sets.map((s) => `${fmtNum(s.weight)}×${s.reps}`).join('  ') + ` (${unitLabel(e.unit)})`
}

/** Value to chart for one entry: top weight, or total reps/seconds when there is no load. */
export function metric(e: EntryLog) {
  const sets = doneSets(e)
  const top = Math.max(0, ...sets.map((s) => s.weight ?? 0))
  if (top > 0) return { value: top, label: unitLabel(e.unit) }
  return { value: sets.reduce((a, s) => a + (s.reps ?? 0), 0), label: e.kind === 'time' ? 'วิ รวม' : 'ครั้งรวม' }
}

export function toCSV(sessions: Session[]) {
  const rows = [['date', 'day', 'exercise', 'unit', 'set', 'weight', 'reps', 'note']]
  for (const s of [...finished(sessions)].reverse()) {
    for (const e of s.entries) {
      doneSets(e).forEach((st, i) =>
        rows.push([s.date, s.day, e.name, e.unit, String(i + 1), st.weight == null ? '' : String(st.weight), String(st.reps ?? ''), i === 0 ? e.note ?? '' : '']),
      )
    }
    if (s.cardio?.minutes) rows.push([s.date, s.day, s.cardio.name, 'min', '', '', String(s.cardio.minutes), s.cardio.note])
  }
  return rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(',')).join('\n')
}
