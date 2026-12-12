import { useMemo, useState } from 'react'
import { db } from '../db'
import { lastEntry, suggest, summarizeSets, type Suggestion } from '../logic'
import { COOLDOWN_LOWER, WARMUP_LOWER } from '../seed'
import { unlockAudio } from '../timer'
import type { Cardio, EntryLog, Exercise, Session, Settings, Unit } from '../types'
import { DAY_LABEL, DAY_SUBTITLE, isLowerDay, unitLabel } from '../types'
import { fmtDate, fmtDateLong, fmtSec, slug } from '../util'
import { Modal, Stepper } from './common'

const weightStep = (u: Unit, ex?: Exercise) => (ex && ex.step > 0 ? ex.step : u === 'lbs' ? 5 : u === 'kg_side' ? 1.25 : 2.5)

interface Props {
  session: Session
  sessions: Session[]
  exercises: Exercise[]
  cardio: Cardio[]
  settings: Settings
  startRest: (sec: number, label: string) => void
  onClose: () => void
}

export function Workout({ session, sessions, exercises, cardio, settings, startRest, onClose }: Props) {
  const editingPast = session.finishedAt != null
  const [showWarm, setShowWarm] = useState(!editingPast && session.warmup?.length === 0)
  const [showCool, setShowCool] = useState(false)
  const [adding, setAdding] = useState(false)

  const save = (s: Session) => db.sessions.put(s)
  const setEntry = (i: number, e: EntryLog) => {
    const entries = session.entries.slice()
    entries[i] = e
    void save({ ...session, entries })
  }

  const exFor = (key: string) =>
    exercises.find((x) => x.key === key && x.day === session.day) ?? exercises.find((x) => x.key === key)

  const total = session.entries.reduce((a, e) => a + e.sets.length, 0)
  const done = session.entries.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)
  const lower = isLowerDay(session.day)
  const cardioTarget = cardio.find((c) => c.day === session.day)

  const finish = async () => {
    const left = total - done
    if (left > 0 && !confirm(`ยังมี ${left} เซ็ตที่ยังไม่ติ๊ก — บันทึกเฉพาะเซ็ตที่ติ๊กแล้ว?`)) return
    await save({ ...session, finishedAt: session.finishedAt ?? Date.now() })
    onClose()
  }
  const discard = async () => {
    if (!confirm('ทิ้งการเล่นครั้งนี้? ข้อมูลของวันนี้จะหายทั้งหมด')) return
    await db.sessions.delete(session.id)
    onClose()
  }
  const toggleWarm = (i: number) => {
    const w = new Set(session.warmup ?? [])
    if (w.has(i)) w.delete(i)
    else w.add(i)
    void save({ ...session, warmup: [...w] })
  }

  return (
    <div className="screen">
      <header className="w-head">
        <div>
          <div className="eyebrow">{editingPast ? `แก้บันทึก · ${fmtDateLong(session.date)}` : fmtDateLong(session.date)}</div>
          <h1>
            {DAY_LABEL[session.day]} <span className="muted">· {DAY_SUBTITLE[session.day]}</span>
          </h1>
        </div>
        <div className="progress-pill">
          {done}/{total}
        </div>
      </header>

      {lower && (
        <section className="card">
          <button className="collapse-head" onClick={() => setShowWarm((v) => !v)}>
            <span>🔥 วอร์มอัพวันขา ({session.warmup?.length ?? 0}/{WARMUP_LOWER.length})</span>
            <span>{showWarm ? '▴' : '▾'}</span>
          </button>
          {showWarm && (
            <ul className="checklist">
              {WARMUP_LOWER.map((t, i) => (
                <li key={i}>
                  <label>
                    <input type="checkbox" checked={session.warmup?.includes(i) ?? false} onChange={() => toggleWarm(i)} />
                    <span>{t}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {session.entries.map((entry, i) => {
        const ex = exFor(entry.key)
        const last = lastEntry(sessions, entry.key, session.id)
        const sug = ex ? suggest(ex, last?.entry, settings) : null
        return (
          <ExerciseCard
            key={entry.key + i}
            entry={entry}
            ex={ex}
            last={last}
            sug={editingPast ? null : sug}
            onChange={(e) => setEntry(i, e)}
            onRemove={() => {
              if (!confirm(`เอา ${entry.name} ออกจากวันนี้?`)) return
              void save({ ...session, entries: session.entries.filter((_, j) => j !== i) })
            }}
            onSetDone={() => {
              unlockAudio()
              if (!editingPast) startRest(ex?.restSec ?? 90, entry.name)
            }}
          />
        )
      })}

      <button className="secondary wide" onClick={() => setAdding(true)}>
        + เพิ่มท่าเฉพาะวันนี้
      </button>

      {session.cardio && (
        <section className="card">
          <div className="ex-title">
            <h3>🚴 คาร์ดิโอ: {session.cardio.name}</h3>
          </div>
          {cardioTarget && (
            <p className="muted small">
              เป้า {cardioTarget.target} · {cardioTarget.note}
            </p>
          )}
          <div className="cardio-row">
            <label className="field-inline">
              <span>นาที</span>
              <Stepper
                value={session.cardio.minutes}
                step={1}
                ariaLabel="นาที"
                onChange={(v) => save({ ...session, cardio: { ...session.cardio!, minutes: v } })}
              />
            </label>
          </div>
          <input
            className="text"
            placeholder="โน้ต เช่น level 5 / ชัน 12% pace 5.0"
            value={session.cardio.note}
            onChange={(e) => save({ ...session, cardio: { ...session.cardio!, note: e.currentTarget.value } })}
          />
        </section>
      )}

      {lower && (
        <section className="card">
          <button className="collapse-head" onClick={() => setShowCool((v) => !v)}>
            <span>🧘 คูลดาวน์</span>
            <span>{showCool ? '▴' : '▾'}</span>
          </button>
          {showCool && (
            <ul className="plain">
              {COOLDOWN_LOWER.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      <textarea
        className="text"
        rows={2}
        placeholder="โน้ตของวันนี้ (นอนน้อย / เจ็บตรงไหน ฯลฯ)"
        value={session.note ?? ''}
        onChange={(e) => save({ ...session, note: e.currentTarget.value })}
      />

      <div className="finish-row">
        {!editingPast && (
          <button className="danger-ghost" onClick={discard}>
            ทิ้ง
          </button>
        )}
        <button className="primary grow" onClick={editingPast ? onClose : finish}>
          {editingPast ? 'เสร็จ' : 'จบการเล่น ✓'}
        </button>
      </div>

      {adding && (
        <AddAdhoc
          onClose={() => setAdding(false)}
          onAdd={(name, unit, sets) => {
            const entry: EntryLog = {
              key: slug(name),
              name,
              kind: 'reps',
              unit,
              sets: Array.from({ length: sets }, () => ({ weight: unit === 'bw' ? 0 : null, reps: null, done: false })),
            }
            void save({ ...session, entries: [...session.entries, entry] })
            setAdding(false)
          }}
        />
      )}
    </div>
  )
}

function ExerciseCard({
  entry,
  ex,
  last,
  sug,
  onChange,
  onRemove,
  onSetDone,
}: {
  entry: EntryLog
  ex: Exercise | undefined
  last: { session: Session; entry: EntryLog } | null
  sug: Suggestion | null
  onChange: (e: EntryLog) => void
  onRemove: () => void
  onSetDone: () => void
}) {
  const [showNote, setShowNote] = useState(!!entry.note)
  const [showTip, setShowTip] = useState(false)
  const allDone = entry.sets.length > 0 && entry.sets.every((s) => s.done)
  const nDone = entry.sets.filter((s) => s.done).length
  const wStep = weightStep(entry.unit, ex)
  const isTime = entry.kind === 'time'
  const target = useMemo(() => {
    if (!ex) return null
    const rest = ex.restSec >= 60 ? fmtSec(ex.restSec) : `${ex.restSec} วิ`
    return `${ex.sets} × ${ex.min}–${ex.max}${isTime ? ' วิ' : ''}${ex.perSide ? ' /ข้าง' : ''} · พัก ${rest}`
  }, [ex, isTime])

  const update = (j: number, patch: Partial<EntryLog['sets'][number]>) => {
    const sets = entry.sets.map((s, k) => (k === j ? { ...s, ...patch } : s))
    onChange({ ...entry, sets })
  }

  return (
    <section className={`card ex-card${allDone ? ' all-done' : ''}`}>
      <div className="ex-title">
        <h3>{entry.name}</h3>
        <span className="count">
          {nDone}/{entry.sets.length}
        </span>
      </div>
      {target && <div className="target">{target}</div>}
      {last && (
        <div className="last">
          ครั้งก่อน {fmtDate(last.session.date)}: {summarizeSets(last.entry)}
        </div>
      )}
      {sug && <div className={`sug sug-${sug.type}`}>{sug.type === 'up' ? '↑ ' : sug.type === 'harder' ? '⚡ ' : ''}{sug.text}</div>}
      {ex?.note && (
        <button className="tip-toggle" onClick={() => setShowTip((v) => !v)}>
          {showTip ? ex.note : 'ℹ︎ วิธีทำ'}
        </button>
      )}

      <div className="set-grid">
        <div className="set-h">เซ็ต</div>
        <div className="set-h">{entry.unit === 'bw' ? 'ถ่วง kg' : unitLabel(entry.unit)}</div>
        <div className="set-h">{isTime ? 'วินาที' : 'ครั้ง'}</div>
        <div className="set-h" />
        {entry.sets.map((s, j) => (
          <SetRow
            key={j}
            n={j + 1}
            s={s}
            wStep={wStep}
            repStep={isTime ? 5 : 1}
            decimal={entry.unit !== 'lbs'}
            onChange={(p) => update(j, p)}
            onDone={() => {
              const nowDone = !s.done
              const sets = entry.sets.map((x, k) => {
                if (k === j) return { ...x, done: nowDone, reps: x.reps ?? ex?.min ?? null }
                // carry this weight to the next unticked set when it was the same as before
                if (nowDone && k === j + 1 && !x.done && x.weight == null) return { ...x, weight: s.weight }
                return x
              })
              onChange({ ...entry, sets })
              if (nowDone) onSetDone()
            }}
          />
        ))}
      </div>

      <div className="ex-actions">
        <button
          className="ghost small"
          onClick={() => {
            const lastSet = entry.sets[entry.sets.length - 1]
            onChange({ ...entry, sets: [...entry.sets, { weight: lastSet?.weight ?? null, reps: lastSet?.reps ?? null, done: false }] })
          }}
        >
          + เซ็ต
        </button>
        {entry.sets.length > 0 && (
          <button className="ghost small" onClick={() => onChange({ ...entry, sets: entry.sets.slice(0, -1) })}>
            − เซ็ต
          </button>
        )}
        <button className="ghost small" onClick={() => setShowNote((v) => !v)}>
          โน้ต
        </button>
        <button className="ghost small danger-text" onClick={onRemove}>
          ข้ามท่า
        </button>
      </div>
      {showNote && (
        <input
          className="text"
          placeholder="โน้ตของท่านี้"
          value={entry.note ?? ''}
          onChange={(e) => onChange({ ...entry, note: e.currentTarget.value })}
        />
      )}
    </section>
  )
}

function SetRow({
  n,
  s,
  wStep,
  repStep,
  decimal,
  onChange,
  onDone,
}: {
  n: number
  s: EntryLog['sets'][number]
  wStep: number
  repStep: number
  decimal: boolean
  onChange: (p: Partial<EntryLog['sets'][number]>) => void
  onDone: () => void
}) {
  return (
    <>
      <div className={`set-n${s.done ? ' done' : ''}`}>{n}</div>
      <Stepper value={s.weight} step={wStep} decimal={decimal} ariaLabel={`น้ำหนักเซ็ต ${n}`} onChange={(v) => onChange({ weight: v })} />
      <Stepper value={s.reps} step={repStep} ariaLabel={`ครั้งเซ็ต ${n}`} onChange={(v) => onChange({ reps: v })} />
      <button className={`check${s.done ? ' on' : ''}`} onClick={onDone} aria-label={`ทำเซ็ต ${n} เสร็จ`} aria-pressed={s.done}>
        ✓
      </button>
    </>
  )
}

function AddAdhoc({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string, unit: Unit, sets: number) => void }) {
  const [name, setName] = useState('')
  const [unit, setUnit] = useState<Unit>('lbs')
  const [sets, setSets] = useState(3)
  return (
    <Modal title="เพิ่มท่าเฉพาะวันนี้" onClose={onClose}>
      <p className="muted small">ใช้ชื่อเดิมทุกครั้ง ประวัติของท่าจะต่อกัน (ถ้าอยากให้อยู่ในโปรแกรมถาวร ไปแก้ที่แท็บโปรแกรม)</p>
      <label className="field">
        <span>ชื่อท่า</span>
        <input className="text" value={name} autoFocus onChange={(e) => setName(e.currentTarget.value)} placeholder="เช่น DB Hip Thrust" />
      </label>
      <label className="field">
        <span>หน่วย</span>
        <select className="text" value={unit} onChange={(e) => setUnit(e.currentTarget.value as Unit)}>
          <option value="lbs">ดัมเบล (lbs/ลูก)</option>
          <option value="kg_side">Smith (kg/ข้าง)</option>
          <option value="bw">บอดี้เวท (+kg)</option>
        </select>
      </label>
      <label className="field">
        <span>จำนวนเซ็ต</span>
        <Stepper value={sets} step={1} ariaLabel="จำนวนเซ็ต" onChange={(v) => setSets(Math.max(1, v ?? 1))} />
      </label>
      <button className="primary wide" disabled={!name.trim()} onClick={() => onAdd(name.trim(), unit, sets)}>
        เพิ่ม
      </button>
    </Modal>
  )
}

