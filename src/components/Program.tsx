import { useState } from 'react'
import { db } from '../db'
import type { Cardio, DayId, Exercise, Kind, Unit } from '../types'
import { DAY_LABEL, DAY_ORDER, DAY_SUBTITLE, unitLabel } from '../types'
import { fmtSec, slug, uid } from '../util'
import { Modal, Stepper } from './common'

export function Program({ exercises, cardio }: { exercises: Exercise[]; cardio: Cardio[] }) {
  const [day, setDay] = useState<DayId>('UA')
  const [editing, setEditing] = useState<Exercise | 'new' | null>(null)
  const [editCardio, setEditCardio] = useState(false)
  const list = exercises.filter((e) => e.day === day).sort((a, b) => a.order - b.order)
  const c = cardio.find((x) => x.day === day)

  const move = async (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const a = list[i]
    const b = list[j]
    await db.exercises.bulkPut([
      { ...a, order: b.order },
      { ...b, order: a.order },
    ])
  }
  const remove = async (ex: Exercise) => {
    if (!confirm(`ลบ ${ex.name} ออกจาก ${DAY_LABEL[ex.day]}? (ประวัติเดิมยังอยู่)`)) return
    await db.exercises.delete(ex.id)
  }

  return (
    <div className="screen">
      <h1>โปรแกรม</h1>
      <div className="seg four">
        {DAY_ORDER.map((d) => (
          <button key={d} className={d === day ? 'on' : ''} onClick={() => setDay(d)}>
            {DAY_LABEL[d]}
          </button>
        ))}
      </div>
      <p className="muted small">{DAY_SUBTITLE[day]}</p>

      <section className="card flush">
        {list.map((ex, i) => (
          <div key={ex.id} className="prog-row">
            <button className="prog-main" onClick={() => setEditing(ex)}>
              <b>{ex.name}</b>
              <small className="muted">
                {ex.sets} × {ex.min}–{ex.max}
                {ex.kind === 'time' ? ' วิ' : ''}
                {ex.perSide ? ' /ข้าง' : ''} · {unitLabel(ex.unit)} · พัก {fmtSec(ex.restSec)}
              </small>
            </button>
            <div className="prog-btns">
              <button className="ghost icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น">
                ↑
              </button>
              <button className="ghost icon" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="เลื่อนลง">
                ↓
              </button>
              <button className="ghost icon danger-text" onClick={() => remove(ex)} aria-label="ลบ">
                ✕
              </button>
            </div>
          </div>
        ))}
        <button className="list-row add" onClick={() => setEditing('new')}>
          + เพิ่มท่า
        </button>
      </section>

      <section className="card">
        <div className="ex-title">
          <h3>คาร์ดิโอ: {c?.name ?? '—'}</h3>
          <button className="ghost small" onClick={() => setEditCardio(true)}>
            แก้
          </button>
        </div>
        {c && (
          <p className="muted small">
            {c.target} · {c.note}
          </p>
        )}
      </section>

      <p className="muted small">
        เปลี่ยนชื่อท่า = ประวัติต่อกัน · ถ้าเปลี่ยนเป็นท่าใหม่จริงๆ ให้ลบแล้วเพิ่มใหม่ (ถ้าชื่อตรงกับท่าที่เคยจดไว้ ประวัติจะต่อกันเอง)
      </p>

      {editing && (
        <EditExercise
          ex={editing === 'new' ? null : editing}
          day={day}
          nextOrder={list.length ? Math.max(...list.map((x) => x.order)) + 1 : 0}
          onClose={() => setEditing(null)}
        />
      )}
      {editCardio && (
        <EditCardio c={c ?? { day, name: '', target: '', note: '' }} onClose={() => setEditCardio(false)} />
      )}
    </div>
  )
}

function EditExercise({ ex, day, nextOrder, onClose }: { ex: Exercise | null; day: DayId; nextOrder: number; onClose: () => void }) {
  const [f, setF] = useState<Exercise>(
    ex ?? {
      id: '',
      key: '',
      day,
      order: nextOrder,
      name: '',
      kind: 'reps',
      unit: 'lbs',
      sets: 3,
      min: 8,
      max: 12,
      restSec: 90,
      perSide: false,
      step: 5,
      note: '',
    },
  )
  const set = <K extends keyof Exercise>(k: K, v: Exercise[K]) => setF((x) => ({ ...x, [k]: v }))

  const save = async () => {
    const name = f.name.trim()
    if (!name) return
    const out: Exercise = ex
      ? { ...f, name }
      : { ...f, name, id: `${day}-${uid()}`, key: slug(name) }
    if (out.min > out.max) [out.min, out.max] = [out.max, out.min]
    await db.exercises.put(out)
    onClose()
  }

  return (
    <Modal title={ex ? 'แก้ท่า' : 'เพิ่มท่า'} onClose={onClose}>
      <label className="field">
        <span>ชื่อท่า</span>
        <input className="text" value={f.name} onChange={(e) => set('name', e.currentTarget.value)} placeholder="เช่น DB Hip Thrust" />
      </label>
      <div className="field-row">
        <label className="field">
          <span>หน่วย</span>
          <select
            className="text"
            value={f.unit}
            onChange={(e) => {
              const u = e.currentTarget.value as Unit
              setF((x) => ({ ...x, unit: u, step: u === 'lbs' ? 5 : u === 'kg_side' ? 1.25 : 0 }))
            }}
          >
            <option value="lbs">ดัมเบล lbs/ลูก</option>
            <option value="kg_side">Smith kg/ข้าง</option>
            <option value="bw">บอดี้เวท +kg</option>
          </select>
        </label>
        <label className="field">
          <span>นับเป็น</span>
          <select className="text" value={f.kind} onChange={(e) => set('kind', e.currentTarget.value as Kind)}>
            <option value="reps">ครั้ง</option>
            <option value="time">วินาที</option>
          </select>
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>เซ็ต</span>
          <Stepper value={f.sets} step={1} ariaLabel="เซ็ต" onChange={(v) => set('sets', Math.max(1, v ?? 1))} />
        </label>
        <label className="field">
          <span>พัก (วิ)</span>
          <Stepper value={f.restSec} step={15} ariaLabel="พัก" onChange={(v) => set('restSec', v ?? 0)} />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>{f.kind === 'time' ? 'วิ ต่ำสุด' : 'ครั้งต่ำสุด'}</span>
          <Stepper value={f.min} step={1} ariaLabel="ต่ำสุด" onChange={(v) => set('min', v ?? 0)} />
        </label>
        <label className="field">
          <span>{f.kind === 'time' ? 'วิ เพดาน' : 'ครั้งเพดาน'}</span>
          <Stepper value={f.max} step={1} ariaLabel="เพดาน" onChange={(v) => set('max', v ?? 0)} />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>เพิ่มทีละ ({f.unit === 'kg_side' ? 'kg/ข้าง' : f.unit === 'lbs' ? 'lbs' : 'kg'})</span>
          <Stepper value={f.step} step={f.unit === 'lbs' ? 5 : 1.25} decimal ariaLabel="เพิ่มทีละ" onChange={(v) => set('step', v ?? 0)} />
        </label>
        <label className="field check-field">
          <input type="checkbox" checked={f.perSide} onChange={(e) => set('perSide', e.currentTarget.checked)} />
          <span>ทำทีละข้าง</span>
        </label>
      </div>
      <label className="field">
        <span>โน้ต / วิธีทำ</span>
        <textarea className="text" rows={2} value={f.note} onChange={(e) => set('note', e.currentTarget.value)} />
      </label>
      {ex && <p className="muted small">เปลี่ยนชื่อแล้วประวัติจะยังต่อกับท่าเดิม</p>}
      <button className="primary wide" disabled={!f.name.trim()} onClick={save}>
        บันทึก
      </button>
    </Modal>
  )
}

function EditCardio({ c, onClose }: { c: Cardio; onClose: () => void }) {
  const [f, setF] = useState(c)
  return (
    <Modal title={`คาร์ดิโอ ${DAY_LABEL[c.day]}`} onClose={onClose}>
      <label className="field">
        <span>เครื่อง</span>
        <input className="text" value={f.name} onChange={(e) => setF({ ...f, name: e.currentTarget.value })} />
      </label>
      <label className="field">
        <span>เป้า</span>
        <input className="text" value={f.target} onChange={(e) => setF({ ...f, target: e.currentTarget.value })} />
      </label>
      <label className="field">
        <span>โน้ต</span>
        <input className="text" value={f.note} onChange={(e) => setF({ ...f, note: e.currentTarget.value })} />
      </label>
      <button
        className="primary wide"
        onClick={async () => {
          await db.cardio.put(f)
          onClose()
        }}
      >
        บันทึก
      </button>
    </Modal>
  )
}
