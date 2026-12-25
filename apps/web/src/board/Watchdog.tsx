import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createPace } from './pace'
import { idle, lastMove } from './rest'
import { level } from './warm'

/** Bàn đang chuyển động mà vẽ chậm thì hạ mức hình (CN-17/AC-18). */
export function Watchdog({ onSlow }: { onSlow: () => void }) {
  const run = useRef({ last: 0, moving: false, pace: createPace() })
  useFrame(() => {
    const r = run.current
    const now = performance.now()
    // Khung của nhịp nền tới thưa là do hẹn giờ, không phải máy chậm.
    const pace = idle.tick && !r.moving ? 'ok' : r.pace(now - r.last, r.moving, level.now)
    // Chạy sau `ShadowCache`: người đọc cuối cùng thì xoá cờ.
    idle.tick = false
    r.moving = lastMove() > r.last
    r.last = now
    if (pace !== 'ok') onSlow()
  })
  return null
}
