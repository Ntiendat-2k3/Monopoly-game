import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { idle } from './rest'

/**
 * Cảnh nền vẽ đều 30 khung mỗi giây ở mọi màn hình. Hẹn giờ thẳng 33 ms thì trễ vài mili giây là lỡ một nhịp màn hình, chỉ còn 20 khung:
 * ngủ một quãng rồi canh theo nhịp màn hình (CN-17/AC-21).
 */
const NAP_MS = 8
const AMBIENT_MS = 29

/** Gọi `draw` trước mỗi khung với giờ của cảnh nền (giây), và tự xin khung kế tiếp. `alive` tắt thì giờ đứng lại, trừ lúc `busy`. */
export function useAmbient(alive: boolean, draw: (t: number) => void, busy: () => boolean = () => false) {
  const invalidate = useThree((s) => s.invalidate)
  const clock = useRef({ t: 8, last: 0, timer: 0, beat: 0, step: 0 })

  useEffect(() => {
    invalidate()
    const c = clock.current
    return () => {
      clearTimeout(c.timer)
      cancelAnimationFrame(c.beat)
    }
  }, [alive, invalidate])

  useFrame(() => {
    const c = clock.current
    const now = performance.now()
    const runs = alive || busy()
    if (runs) c.t += Math.min(0.1, (now - c.last) / 1000)
    c.last = now
    draw(c.t)
    if (!runs) return
    clearTimeout(c.timer)
    cancelAnimationFrame(c.beat)
    // `invalidate` vẽ ở nhịp kế tiếp, nên xin sớm một nhịp; `step` là độ dài một nhịp của màn hình này.
    let before = 0
    const wait = (beat: number) => {
      if (before) c.step = c.step ? Math.min(c.step, beat - before) : beat - before
      before = beat
      if (c.step === 0 || beat + c.step - now < AMBIENT_MS) c.beat = requestAnimationFrame(wait)
      else {
        idle.tick = true
        invalidate()
      }
    }
    c.timer = window.setTimeout(() => {
      c.beat = requestAnimationFrame(wait)
    }, NAP_MS)
  }, -1)
}
