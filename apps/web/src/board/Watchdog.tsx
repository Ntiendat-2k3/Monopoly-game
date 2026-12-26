import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createPace, SETTLE_MS } from './pace'
import { idle, lastMove } from './rest'
import { level } from './warm'

/** Bàn đang chuyển động mà vẽ chậm thì báo, để nhắc người chơi hạ đồ họa (CN-17/AC-18). Dựng lại (đổi `key`) thì chờ bàn ổn định rồi mới xét. */
export function Watchdog({ onSlow }: { onSlow: () => void }) {
  const run = useRef({ last: 0, moving: false, pace: createPace(SETTLE_MS) })
  useFrame(() => {
    const r = run.current
    const now = performance.now()
    r.last ||= now
    // Khung của nhịp nền tới thưa là do hẹn giờ, không phải máy chậm.
    const pace = idle.tick && !r.moving ? 'ok' : r.pace(now - r.last, r.moving)
    // Chạy sau `ShadowCache`: người đọc cuối cùng thì xoá cờ.
    idle.tick = false
    r.moving = lastMove() > r.last
    r.last = now
    if (pace !== 'ok' && level.now > 0) onSlow()
  })
  return null
}
