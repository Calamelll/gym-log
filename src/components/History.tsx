import { useMemo, useState } from 'react'
import { db } from '../db'
import { doneSets, finished, historyFor, metric, summarizeSets } from '../logic'
import type { Exercise, Session } from '../types'
import { DAY_LABEL, DAY_ORDER } from '../types'
import { fmtDate, fmtDateLong } from '../util'
import { Sparkline } from './common'

interface Props {
  sessions: Session[]
  exercises: Exercise[]
  onEdit: (id: string) => void
}

export function History({ sessions, exercises, onEdit }: Props) {
  const [mode, setMode] = useState<'day' | 'ex'>('day')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const list = finished(sessions)

  const keys = useMemo(() => {
    const names = new Map<string, string>()
    // program order first, then anything else that has history
    for (const d of DAY_ORDER)
      for (const ex of exercises.filter((e) => e.day === d).sort((a, b) => a.order - b.order)) if (!names.has(ex.key)) names.set(ex.key, ex.name)
    const extra = new Map<string, string>()
    for (const s of list) for (const e of s.entries) if (!names.has(e.key) && !extra.has(e.key) && doneSets(e).length) extra.set(e.key, e.name)
    return [...names, ...extra].map(([key, name]) => ({ key, name, hist: historyFor(sessions, key) }))
  }, [exercises, list, sessions])

  if (openKey) {
    const k = keys.find((x) => x.key === openKey)
    const hist = k?.hist ?? []
    const pts = [...hist].reverse().map((h) => ({ label: fmtDate(h.session.date), value: metric(h.entry).value }))
    const unit = hist[0] ? metric(hist[0].entry).label : ''
    return (
      <div className="screen">
        <button className="ghost back" onClick={() => setOpenKey(null)}>
          ‹ กลับ
        </button>
        <h1>{k?.name}</h1>
        <section className="card">
          <div className="eyebrow">{unit === 'ครั้งรวม' || unit === 'วิ รวม' ? unit : `น้ำหนักสูงสุด (${unit})`}</div>
          <Sparkline points={pts} unit={unit} />
        </section>
        {hist.length === 0 && <p className="muted">ยังไม่มีบันทึก</p>}
        {hist.map(({ session, entry }) => (
          <div key={session.id} className="hist-row">
            <div className="hist-date">
              {fmtDate(session.date)} <small className="muted">{DAY_LABEL[session.day]}</small>
            </div>
            <div>{summarizeSets(entry)}</div>
            {entry.note && <div className="muted small">{entry.note}</div>}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="screen">
      <h1>ประวัติ</h1>
      <div className="seg">
        <button className={mode === 'day' ? 'on' : ''} onClick={() => setMode('day')}>
          ตามวัน
        </button>
        <button className={mode === 'ex' ? 'on' : ''} onClick={() => setMode('ex')}>
          ตามท่า
        </button>
      </div>

      {mode === 'day' &&
        (list.length === 0 ? (
          <p className="muted">ยังไม่มีบันทึก</p>
        ) : (
          list.map((s) => (
            <section key={s.id} className="card">
              <div className="ex-title">
                <h3>
                  {fmtDateLong(s.date)} <span className={`day-tag d-${s.day}`}>{DAY_LABEL[s.day]}</span>
                </h3>
              </div>
              <ul className="sum-list">
                {s.entries
                  .filter((e) => doneSets(e).length)
                  .map((e, i) => (
                    <li key={i}>
                      <span className="sum-name">{e.name}</span>
                      <span className="sum-val">{summarizeSets(e)}</span>
                    </li>
                  ))}
                {s.cardio?.minutes ? (
                  <li>
                    <span className="sum-name">{s.cardio.name}</span>
                    <span className="sum-val">
                      {s.cardio.minutes} นาที {s.cardio.note && `· ${s.cardio.note}`}
                    </span>
                  </li>
                ) : null}
              </ul>
              {s.note && <p className="muted small">📝 {s.note}</p>}
              <div className="ex-actions">
                <button className="ghost small" onClick={() => onEdit(s.id)}>
                  แก้
                </button>
                <button
                  className="ghost small danger-text"
                  onClick={() => confirm(`ลบบันทึกวันที่ ${fmtDate(s.date)}?`) && void db.sessions.delete(s.id)}
                >
                  ลบ
                </button>
              </div>
            </section>
          ))
        ))}

      {mode === 'ex' && (
        <section className="card flush">
          {keys.map((k) => {
            const last = k.hist[0]
            return (
              <button key={k.key} className="list-row" onClick={() => setOpenKey(k.key)}>
                <span>
                  <b>{k.name}</b>
                  <small className="muted">{last ? `${fmtDate(last.session.date)} · ${summarizeSets(last.entry)}` : 'ยังไม่มีบันทึก'}</small>
                </span>
                <span className="muted">›</span>
              </button>
            )
          })}
        </section>
      )}
    </div>
  )
}
