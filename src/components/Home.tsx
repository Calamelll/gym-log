import { useState } from 'react'
import { db } from '../db'
import { finished, lastDateOfDay, lastEntry, newSession, nextDay, suggest } from '../logic'
import type { Cardio, DayId, Exercise, Session, Settings } from '../types'
import { DAY_LABEL, DAY_ORDER, DAY_SUBTITLE, isLowerDay } from '../types'
import { daysAgo, fmtDate, isIOS, isStandalone } from '../util'

interface Props {
  sessions: Session[]
  exercises: Exercise[]
  cardio: Cardio[]
  settings: Settings
  goSettings: () => void
}

export function Home({ sessions, exercises, cardio, settings, goSettings }: Props) {
  const suggested = nextDay(sessions)
  const [picked, setDay] = useState<DayId | null>(null)
  const day = picked ?? suggested
  const list = exercises.filter((e) => e.day === day).sort((a, b) => a.order - b.order)
  const lastDate = lastDateOfDay(sessions, day)
  const done = finished(sessions)
  const needBackup =
    done.length > 0 &&
    (settings.lastExportAt == null
      ? true
      : done.some((s) => (s.finishedAt ?? 0) > settings.lastExportAt!) && Date.now() - settings.lastExportAt > 7 * 86400000)

  const start = async () => {
    const c = cardio.find((x) => x.day === day)
    await db.sessions.put(newSession(day, exercises, c?.name ?? null, sessions, settings))
  }

  return (
    <div className="screen">
      <header className="home-head">
        <div className="eyebrow">Gym Log</div>
        <h1>วันนี้เล่นอะไร</h1>
      </header>

      {isIOS() && !isStandalone() && (
        <div className="banner warn">
          <b>ติดตั้งก่อนใช้จริง:</b> กดปุ่มแชร์ของ Safari → “Add to Home Screen” แล้วเปิดจากไอคอนเท่านั้น
          ไม่งั้น Safari อาจล้างข้อมูลทิ้งได้
        </div>
      )}
      {needBackup && (
        <button className="banner info" onClick={goSettings}>
          💾 ยังไม่ได้สำรองข้อมูล{settings.lastExportAt ? 'มาเกิน 7 วัน' : ''} — แตะเพื่อสำรอง
        </button>
      )}

      <div className="day-chips">
        {DAY_ORDER.map((d) => {
          const ld = lastDateOfDay(sessions, d)
          return (
            <button key={d} className={`chip${d === day ? ' on' : ''}`} onClick={() => setDay(d)}>
              <b>{DAY_LABEL[d]}</b>
              <small>{d === suggested ? 'แนะนำ' : ld ? fmtDate(ld) : 'ยังไม่เคย'}</small>
            </button>
          )
        })}
      </div>

      <section className="card hero">
        <div className="eyebrow">{day === suggested ? 'ถัดไปตามรอบ' : 'เลือกเอง'}</div>
        <h2>
          {DAY_LABEL[day]} <span className="muted">· {DAY_SUBTITLE[day]}</span>
        </h2>
        <p className="muted small">
          {lastDate ? `ครั้งล่าสุด ${fmtDate(lastDate)} (${daysAgo(lastDate) === 0 ? 'วันนี้' : `${daysAgo(lastDate)} วันก่อน`})` : 'ยังไม่เคยเล่นวันนี้'}
        </p>
        <ul className="preview">
          {list.map((ex) => {
            const sug = suggest(ex, lastEntry(sessions, ex.key)?.entry, settings)
            return (
              <li key={ex.id}>
                <span>{ex.name}</span>
                {sug?.type === 'up' && <span className="badge up">↑</span>}
                {sug?.type === 'harder' && <span className="badge harder">⚡</span>}
              </li>
            )
          })}
        </ul>
        {isLowerDay(day) && <p className="hint">พรุ่งนี้เล่นบาส? เลือกวัน Upper แทน</p>}
        <button className="primary wide big" onClick={start}>
          เริ่ม {DAY_LABEL[day]}
        </button>
      </section>
    </div>
  )
}
