export type DayId = 'UA' | 'LA' | 'UB' | 'LB'

export const DAY_ORDER: DayId[] = ['UA', 'LA', 'UB', 'LB']

export const DAY_LABEL: Record<DayId, string> = {
  UA: 'Upper A',
  LA: 'Lower A',
  UB: 'Upper B',
  LB: 'Lower B',
}

export const DAY_SUBTITLE: Record<DayId, string> = {
  UA: 'เน้นแรง',
  LA: 'เน้น Squat',
  UB: 'เน้นปริมาณ',
  LB: 'เน้นสะโพก/ก้น',
}

export const isLowerDay = (d: DayId) => d === 'LA' || d === 'LB'

/** kg_side = Smith plates per side, lbs = dumbbell per hand, bw = bodyweight (+ added kg) */
export type Unit = 'kg_side' | 'lbs' | 'bw'

/** reps = sets of reps, time = sets of seconds (plank) */
export type Kind = 'reps' | 'time'

export interface Exercise {
  id: string
  /** history key: entries with the same key share history (kept when renaming) */
  key: string
  day: DayId
  order: number
  name: string
  kind: Kind
  unit: Unit
  sets: number
  min: number
  max: number
  restSec: number
  perSide: boolean
  /** weight step when progressing (kg per side for kg_side, lbs for lbs, kg for bw) */
  step: number
  note: string
}

export interface Cardio {
  day: DayId
  name: string
  target: string
  note: string
}

export interface SetLog {
  weight: number | null
  reps: number | null
  done: boolean
}

export interface EntryLog {
  key: string
  name: string
  kind: Kind
  unit: Unit
  sets: SetLog[]
  note?: string
}

export interface Session {
  id: string
  date: string // YYYY-MM-DD local
  day: DayId
  startedAt: number
  finishedAt: number | null
  entries: EntryLog[]
  cardio: { name: string; minutes: number | null; note: string } | null
  note?: string
  warmup?: number[]
  imported?: boolean
}

export interface Settings {
  id: 'settings'
  maxDbLbs: number
  lastExportAt: number | null
  seeded: boolean
}

export const unitLabel = (u: Unit) => (u === 'kg_side' ? 'kg/ข้าง' : u === 'lbs' ? 'lbs' : '+kg')
