import { useRef, useState } from 'react'
import { HOTEL_LEVEL } from '@benden/rules'
import type { Levels } from './board/placement'
import { report, type Measured } from './perf'

/** Một lần đo đang chạy; `board/Meter.tsx` đếm khung rồi gọi `onDone`. */
export type Measuring = { id: number; ms: number; onDone: (m: Measured) => void }

const RUNS = [
  ['Đo 10 giây', 10_000, 'measure-short'],
  ['Đo 30 phút', 30 * 60_000, 'measure-long'],
] as const

/** Bảng đo trên chính máy đang mở, chỉ hiện với `?do=1` (YC-43). */
export function MeterPanel({
  measuring,
  onMeasure,
  levels,
}: {
  measuring: Measuring | null
  onMeasure: (m: Measuring | null) => void
  levels: Levels
}) {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const count = useRef(0)
  const buildings = Object.values(levels).reduce((sum, level) => sum + (level >= HOTEL_LEVEL ? 1 : level), 0)
  const start = (ms: number) => {
    setText('')
    setCopied(false)
    onMeasure({
      id: ++count.current,
      ms,
      onDone: (m) => {
        setText(report(m, buildings))
        onMeasure(null)
      },
    })
  }
  return (
    <div className="meter" data-testid="meter">
      {measuring ? (
        <p>
          Đang đo {measuring.ms >= 60_000 ? `${measuring.ms / 60_000} phút` : `${measuring.ms / 1000} giây`}, giữ trang này mở…{' '}
          <button onClick={() => onMeasure(null)}>Dừng</button>
        </p>
      ) : (
        RUNS.map(([label, ms, id]) => (
          <button key={id} onClick={() => start(ms)} data-testid={id}>
            {label}
          </button>
        ))
      )}
      {text && (
        <>
          <button
            data-testid="copy-measure"
            onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
          >
            {copied ? 'Đã chép' : 'Chép số đo'}
          </button>
          <pre data-testid="measure-result">{text}</pre>
        </>
      )}
    </div>
  )
}
