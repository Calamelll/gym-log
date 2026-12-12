import { useEffect, type ReactNode } from 'react'
import { fmtNum } from '../util'

export function Stepper({
  value,
  step,
  onChange,
  placeholder = '–',
  decimal = false,
  ariaLabel,
}: {
  value: number | null
  step: number
  onChange: (v: number | null) => void
  placeholder?: string
  decimal?: boolean
  ariaLabel: string
}) {
  const bump = (d: number) => {
    const v = Math.max(0, Math.round(((value ?? 0) + d) * 100) / 100)
    onChange(v)
  }
  return (
    <div className="stepper">
      <button type="button" className="step-btn" onClick={() => bump(-step)} aria-label={`ลด ${ariaLabel}`}>
        −
      </button>
      <input
        className="step-input"
        type="number"
        inputMode={decimal ? 'decimal' : 'numeric'}
        aria-label={ariaLabel}
        value={value == null ? '' : fmtNum(value)}
        placeholder={placeholder}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const t = e.currentTarget.value
          onChange(t === '' ? null : Number(t))
        }}
      />
      <button type="button" className="step-btn" onClick={() => bump(step)} aria-label={`เพิ่ม ${ariaLabel}`}>
        +
      </button>
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="ghost" onClick={onClose} aria-label="ปิด">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Sparkline({ points, unit }: { points: { label: string; value: number }[]; unit: string }) {
  if (points.length < 2) return <p className="muted small">ต้องมีอย่างน้อย 2 ครั้งถึงจะเห็นกราฟ</p>
  const W = 320
  const H = 120
  const pad = { l: 8, r: 8, t: 18, b: 22 }
  const vals = points.map((p) => p.value)
  let lo = Math.min(...vals)
  let hi = Math.max(...vals)
  if (hi === lo) {
    lo -= 1
    hi += 1
  }
  const span = hi - lo || 1
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (points.length - 1)
  const y = (v: number) => pad.t + (1 - (v - lo) / span) * (H - pad.t - pad.b)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`กราฟ ${unit}`}>
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r="3.5" fill="var(--accent)" />
          {(i === 0 || i === points.length - 1 || p.value === Math.max(...vals)) && (
            <text x={x(i)} y={y(p.value) - 7} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="spark-val">
              {fmtNum(p.value)}
            </text>
          )}
        </g>
      ))}
      <text x={pad.l} y={H - 4} className="spark-axis">
        {points[0].label}
      </text>
      <text x={W - pad.r} y={H - 4} textAnchor="end" className="spark-axis">
        {points[points.length - 1].label}
      </text>
    </svg>
  )
}

export async function shareOrDownload(filename: string, text: string, mime: string): Promise<boolean> {
  const file = new File([text], filename, { type: mime })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  return true
}
