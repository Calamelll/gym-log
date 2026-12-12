import { useCallback, useEffect, useRef, useState } from 'react'

let ctx: AudioContext | null = null

/** Call inside a tap so iOS lets us play sound later. */
export function unlockAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    /* no audio */
  }
}

function beep() {
  if (!ctx) return
  const t = ctx.currentTime
  for (const [i, f] of [880, 880, 1320].entries()) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t + i * 0.25)
    g.gain.exponentialRampToValueAtTime(0.4, t + i * 0.25 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.25 + 0.2)
    o.connect(g).connect(ctx.destination)
    o.start(t + i * 0.25)
    o.stop(t + i * 0.25 + 0.22)
  }
  try {
    navigator.vibrate?.([200, 100, 200])
  } catch {
    /* iOS has no vibrate */
  }
}

export interface RestState {
  endsAt: number
  total: number
  label: string
}

const KEY = 'gymlog-rest'

export function useRestTimer() {
  const [rest, setRest] = useState<RestState | null>(() => {
    try {
      const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as RestState | null
      return r && r.endsAt > Date.now() - 60000 ? r : null
    } catch {
      return null
    }
  })
  const [now, setNow] = useState(Date.now())
  const fired = useRef<number | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(rest))
    } catch {
      /* ignore */
    }
  }, [rest])

  useEffect(() => {
    if (!rest) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [rest])

  const remaining = rest ? (rest.endsAt - now) / 1000 : 0

  useEffect(() => {
    if (rest && remaining <= 0 && fired.current !== rest.endsAt) {
      fired.current = rest.endsAt
      beep()
    }
  }, [rest, remaining])

  const start = useCallback((sec: number, label: string) => {
    if (sec <= 0) return
    setNow(Date.now())
    setRest({ endsAt: Date.now() + sec * 1000, total: sec, label })
  }, [])
  const add = useCallback((sec: number) => {
    setRest((r) => (r ? { ...r, endsAt: Math.max(Date.now(), r.endsAt) + sec * 1000, total: r.total + sec } : r))
  }, [])
  const stop = useCallback(() => setRest(null), [])

  return { rest, remaining, start, add, stop }
}

/** Keep the screen awake during a workout where supported. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    const get = async () => {
      try {
        lock = await navigator.wakeLock.request('screen')
      } catch {
        /* ignore */
      }
    }
    void get()
    const onVis = () => document.visibilityState === 'visible' && void get()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      void lock?.release()
    }
  }, [active])
}
