import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createPace } from './pace'
import { lastMove } from './rest'

/** Bàn đang chuyển động mà vẽ chậm thì hạ mức hình (CN-17/AC-18). */
export function Watchdog({ onSlow }: { onSlow: () => void }) {
  const run = useRef({ last: 0, moving: false, pace: createPace() })
  useFrame(() => {
    const r = run.current
    const now = performance.now()
    const pace = r.pace(now - r.last, r.moving)
    r.moving = lastMove() > r.last
    r.last = now
    if (pace !== 'ok') onSlow()
  })
  return null
}
