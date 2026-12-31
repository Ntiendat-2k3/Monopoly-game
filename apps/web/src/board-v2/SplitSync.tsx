import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { split } from '../board/layout'
import { moved } from '../board/rest'
import { sag } from '../board/sinking'
import { smooth } from './shore'
import { setApart, stopSink } from './sink'
import { SAG_DEEP, island } from './split'

const PIECES = ['x', 'y', 'z', 'w'] as const
/** Một mảnh lún xuống hay nổi lên trong chừng này giây. */
const SAG_SECONDS = 2.6

/** Đảo còn nguyên hay đã vỡ theo ván (CN-39). Chạy trước mọi thứ trong khung; không có rồng thì đảo đổi luôn. */
export function SplitSync({ still }: { still: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  /** Từng mảnh đã lún mấy phần, chưa làm mềm */
  const done = useRef([0, 0, 0, 0])
  useFrame((_, delta) => {
    PIECES.forEach((axis, i) => {
      const [was, goal] = [done.current[i]!, split.on && split.flood === i ? 1 : 0]
      if (was === goal) return
      const step = still ? 1 : Math.min(delta, 0.05) / SAG_SECONDS
      const f = (done.current[i] = was < goal ? Math.min(goal, was + step) : Math.max(goal, was - step))
      sag[axis] = SAG_DEEP * smooth(0, 1, f)
      moved()
      invalidate()
    })
    if (split.on === island.y > 0) return
    setApart(split.on)
    moved()
    invalidate()
  }, -3)
  // Đổi sang bộ hình cũ thì trả shader về như chưa có gì.
  useEffect(
    () => () => {
      stopSink(null)
      setApart(false)
      Object.assign(sag, { x: 0, y: 0, z: 0, w: 0 })
    },
    [],
  )
  return null
}
