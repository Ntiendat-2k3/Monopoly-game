import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { split } from '../board/layout'
import { moved } from '../board/rest'
import { setApart, stopSink } from './sink'
import { island } from './split'

/** Đảo còn nguyên hay đã vỡ theo ván (CN-39). Chạy trước mọi thứ trong khung; không có rồng thì đảo đổi luôn. */
export function SplitSync() {
  const invalidate = useThree((s) => s.invalidate)
  useFrame(() => {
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
    },
    [],
  )
  return null
}
