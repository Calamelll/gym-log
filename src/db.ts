import Dexie, { type EntityTable } from 'dexie'
import type { Cardio, Exercise, Session, Settings } from './types'
import { seedCardio, seedExercises, seedSessions } from './seed'

export const db = new Dexie('gym-log') as Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  cardio: EntityTable<Cardio, 'day'>
  sessions: EntityTable<Session, 'id'>
  settings: EntityTable<Settings, 'id'>
}

db.version(1).stores({
  exercises: 'id, day, key',
  cardio: 'day',
  sessions: 'id, date, day, finishedAt',
  settings: 'id',
})

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  maxDbLbs: 25,
  lastExportAt: null,
  seeded: true,
}

/** First run: load the program and the history imported from the Sheet. */
export async function ensureSeeded() {
  const s = await db.settings.get('settings')
  if (s?.seeded) return
  await db.transaction('rw', db.exercises, db.cardio, db.sessions, db.settings, async () => {
    await db.exercises.bulkPut(seedExercises())
    await db.cardio.bulkPut(seedCardio())
    await db.sessions.bulkPut(seedSessions())
    await db.settings.put({ ...DEFAULT_SETTINGS, ...(s ?? {}), seeded: true })
  })
}

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('settings')) ?? DEFAULT_SETTINGS
}

export async function requestPersist() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist()
    }
  } catch {
    /* ignore */
  }
}

export interface Backup {
  app: 'gym-log'
  version: 1
  exportedAt: string
  exercises: Exercise[]
  cardio: Cardio[]
  sessions: Session[]
  settings: Settings
}

export async function makeBackup(): Promise<Backup> {
  return {
    app: 'gym-log',
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    cardio: await db.cardio.toArray(),
    sessions: await db.sessions.toArray(),
    settings: await getSettings(),
  }
}

export async function restoreBackup(b: Backup) {
  if (b?.app !== 'gym-log' || !Array.isArray(b.sessions) || !Array.isArray(b.exercises)) {
    throw new Error('ไฟล์นี้ไม่ใช่ไฟล์ backup ของ Gym Log')
  }
  await db.transaction('rw', db.exercises, db.cardio, db.sessions, db.settings, async () => {
    await Promise.all([db.exercises.clear(), db.cardio.clear(), db.sessions.clear()])
    await db.exercises.bulkPut(b.exercises)
    await db.cardio.bulkPut(b.cardio ?? [])
    await db.sessions.bulkPut(b.sessions)
    await db.settings.put({ ...DEFAULT_SETTINGS, ...b.settings, id: 'settings', seeded: true })
  })
}

export async function wipeAndReseed() {
  await db.transaction('rw', db.exercises, db.cardio, db.sessions, db.settings, async () => {
    await Promise.all([db.exercises.clear(), db.cardio.clear(), db.sessions.clear(), db.settings.clear()])
  })
  await ensureSeeded()
}
