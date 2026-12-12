import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { DEFAULT_SETTINGS, db, ensureSeeded, requestPersist } from './db'
import { History } from './components/History'
import { Home } from './components/Home'
import { Program } from './components/Program'
import { SettingsView } from './components/SettingsView'
import { Workout } from './components/Workout'
import { useRestTimer, useWakeLock } from './timer'
import { fmtSec } from './util'

type Tab = 'today' | 'history' | 'program' | 'settings'

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'today', icon: '🏋️', label: 'วันนี้' },
  { id: 'history', icon: '📈', label: 'ประวัติ' },
  { id: 'program', icon: '📋', label: 'โปรแกรม' },
  { id: 'settings', icon: '⚙️', label: 'ตั้งค่า' },
]

export default function App() {
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<Tab>('today')
  const [editId, setEditId] = useState<string | null>(null)
  const timer = useRestTimer()

  useEffect(() => {
    void ensureSeeded().then(() => setReady(true))
    void requestPersist()
  }, [])

  const exercises = useLiveQuery(() => db.exercises.toArray(), [])
  const cardio = useLiveQuery(() => db.cardio.toArray(), [])
  const sessions = useLiveQuery(() => db.sessions.toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('settings'), []) ?? DEFAULT_SETTINGS

  const active = sessions?.find((s) => s.finishedAt == null) ?? null
  const editing = editId ? sessions?.find((s) => s.id === editId) ?? null : null
  const open = editing ?? active
  useWakeLock(!!active && tab === 'today')

  if (!ready || !exercises || !cardio || !sessions) return <div className="loading">กำลังโหลด…</div>

  return (
    <div className="app">
      <main>
        {tab === 'today' &&
          (open ? (
            <Workout
              key={open.id}
              session={open}
              sessions={sessions}
              exercises={exercises}
              cardio={cardio}
              settings={settings}
              startRest={timer.start}
              onClose={() => {
                setEditId(null)
                timer.stop()
                if (editing) setTab('history')
                window.scrollTo(0, 0)
              }}
            />
          ) : (
            <Home sessions={sessions} exercises={exercises} cardio={cardio} settings={settings} goSettings={() => setTab('settings')} />
          ))}
        {tab === 'history' && (
          <History
            sessions={sessions}
            exercises={exercises}
            onEdit={(id) => {
              setEditId(id)
              setTab('today')
              window.scrollTo(0, 0)
            }}
          />
        )}
        {tab === 'program' && <Program exercises={exercises} cardio={cardio} />}
        {tab === 'settings' && <SettingsView settings={settings} sessions={sessions} />}
      </main>

      {timer.rest && (
        <div className={`rest-bar${timer.remaining <= 0 ? ' over' : ''}`}>
          <div className="rest-fill" style={{ width: `${Math.max(0, Math.min(100, (timer.remaining / timer.rest.total) * 100))}%` }} />
          <div className="rest-info">
            <small>{timer.remaining > 0 ? `พัก · ${timer.rest.label}` : 'หมดเวลาพัก — ไปเซ็ตต่อไป!'}</small>
            <b>{timer.remaining > 0 ? fmtSec(timer.remaining) : `+${fmtSec(-timer.remaining)}`}</b>
          </div>
          <button className="rest-btn" onClick={() => timer.add(15)}>
            +15
          </button>
          <button className="rest-btn" onClick={timer.stop}>
            {timer.remaining > 0 ? 'ข้าม' : 'ปิด'}
          </button>
        </div>
      )}

      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'on' : ''}
            onClick={() => {
              if (t.id !== 'today') setEditId(null)
              setTab(t.id)
              window.scrollTo(0, 0)
            }}
          >
            <span className="tab-icon">{t.icon}</span>
            <span>{t.id === 'today' && active ? 'กำลังเล่น' : t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
