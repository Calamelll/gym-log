import { useEffect, useRef, useState } from 'react'
import { db, makeBackup, restoreBackup, wipeAndReseed, type Backup } from '../db'
import { finished, toCSV } from '../logic'
import type { Session, Settings } from '../types'
import { isIOS, isStandalone, todayStr } from '../util'
import { Stepper, shareOrDownload } from './common'

export function SettingsView({ settings, sessions }: { settings: Settings; sessions: Session[] }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null))
  }, [])

  const exportJSON = async () => {
    const b = await makeBackup()
    const ok = await shareOrDownload(`gym-log-backup-${todayStr()}.json`, JSON.stringify(b), 'application/json')
    if (ok) {
      await db.settings.put({ ...settings, lastExportAt: Date.now() })
      setMsg('สำรองแล้ว — เก็บไฟล์ไว้ใน Files / iCloud Drive')
    }
  }
  const exportCSV = async () => {
    await shareOrDownload(`gym-log-${todayStr()}.csv`, toCSV(sessions), 'text/csv')
  }
  const importJSON = async (file: File) => {
    try {
      const b = JSON.parse(await file.text()) as Backup
      const n = b.sessions?.length ?? 0
      if (!confirm(`กู้คืนจากไฟล์นี้ (${n} ครั้ง)? ข้อมูลในเครื่องตอนนี้จะถูกแทนที่ทั้งหมด`)) return
      await restoreBackup(b)
      setMsg('กู้คืนเรียบร้อย')
    } catch (e) {
      alert((e as Error).message || 'อ่านไฟล์ไม่ได้')
    }
  }

  const last = settings.lastExportAt ? new Date(settings.lastExportAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : 'ยังไม่เคย'

  return (
    <div className="screen">
      <h1>ตั้งค่า</h1>

      <section className="card">
        <h3>💾 สำรองข้อมูล</h3>
        <p className="muted small">
          ข้อมูลอยู่ในเครื่องนี้เท่านั้น สำรองล่าสุด: <b>{last}</b> · ทั้งหมด {finished(sessions).length} ครั้ง
        </p>
        <button className="primary wide" onClick={exportJSON}>
          สำรองข้อมูล (.json)
        </button>
        <button className="secondary wide" onClick={() => fileRef.current?.click()}>
          กู้คืนจากไฟล์
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.currentTarget.files?.[0]
            if (f) void importJSON(f)
            e.currentTarget.value = ''
          }}
        />
        <button className="secondary wide" onClick={exportCSV}>
          ส่งออก CSV (ส่งให้ Claude วิเคราะห์)
        </button>
        {msg && <p className="ok small">{msg}</p>}
      </section>

      <section className="card">
        <h3>🏋️ ดัมเบล</h3>
        <label className="field">
          <span>ดัมเบลหนักสุดที่ยิมมี (lbs/ลูก)</span>
          <Stepper value={settings.maxDbLbs} step={5} ariaLabel="ดัมเบลหนักสุด" onChange={(v) => db.settings.put({ ...settings, maxDbLbs: v ?? 25 })} />
        </label>
        <p className="muted small">ถ้าครบเพดานแล้วน้ำหนักถัดไปเกินค่านี้ แอปจะบอกให้ลงช้า 3 วิแทน</p>
      </section>

      <section className="card">
        <h3>📱 ติดตั้งบน iPhone</h3>
        {isStandalone() ? (
          <p className="ok small">เปิดจากหน้าจอหลักอยู่แล้ว ✓</p>
        ) : (
          <ol className="plain">
            <li>เปิดลิงก์นี้ใน Safari</li>
            <li>กดปุ่มแชร์ (สี่เหลี่ยมมีลูกศรขึ้น)</li>
            <li>เลือก “Add to Home Screen” → Add</li>
            <li>จากนี้เปิดจากไอคอน Gym Log เท่านั้น</li>
          </ol>
        )}
        {isIOS() && !isStandalone() && <p className="warn-text small">ถ้าใช้ผ่านแท็บ Safari ธรรมดา ข้อมูลอาจถูกลบเมื่อไม่ได้เปิด 7 วัน</p>}
        <p className="muted small">
          พื้นที่เก็บแบบถาวร: {persisted == null ? 'ไม่ทราบ' : persisted ? 'เปิดแล้ว ✓' : 'ยังไม่เปิด (สำรองข้อมูลเป็นระยะ)'}
        </p>
      </section>

      <section className="card">
        <h3>⚠️ รีเซ็ต</h3>
        <p className="muted small">ล้างทุกอย่างแล้วกลับไปเป็นโปรแกรมเริ่มต้น + บันทึกที่ย้ายมาจาก Sheet</p>
        <button
          className="danger-ghost wide"
          onClick={async () => {
            if (!confirm('ล้างข้อมูลทั้งหมดในเครื่องนี้? (สำรองก่อนถ้ายังไม่ได้ทำ)')) return
            await wipeAndReseed()
            setMsg('รีเซ็ตแล้ว')
          }}
        >
          รีเซ็ตข้อมูล
        </button>
      </section>
    </div>
  )
}
