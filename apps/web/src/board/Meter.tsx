import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Measuring } from '../MeterPanel'
import { frameStats } from '../perf'
import { level } from './warm'

const MINUTE = 60_000

/** Đo khung hình lúc bàn chuyển động (YC-34, YC-43): vẽ liên tục, bàn tự xoay, hết giờ thì trả số. */
export function Meter({ measuring }: { measuring: Measuring }) {
  const { ms, onDone } = measuring
  const controls = useThree((s) => s.controls) as OrbitControls | null
  const run = useRef({ last: 0, elapsed: 0, deltas: [] as number[], calls: 0, triangles: 0, done: false })

  useEffect(() => {
    if (!controls) return
    controls.autoRotate = true
    return () => {
      controls.autoRotate = false
    }
  }, [controls])

  // Tab ẩn thì không có khung nào: bỏ khoảng đó, không tính là giật.
  useEffect(() => {
    const skip = () => {
      run.current.last = 0
    }
    document.addEventListener('visibilitychange', skip)
    return () => document.removeEventListener('visibilitychange', skip)
  }, [])

  // Đo lâu thì giữ màn hình sáng; máy không cho thì thôi.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let ended = false
    navigator.wakeLock
      ?.request('screen')
      .then((l) => {
        lock = l
        if (ended) void l.release()
      })
      .catch(() => {})
    return () => {
      ended = true
      void lock?.release()
    }
  }, [])

  useFrame(({ gl, invalidate, viewport }) => {
    const r = run.current
    if (r.done) return
    const now = performance.now()
    if (r.last) {
      r.deltas.push(now - r.last)
      r.elapsed += now - r.last
    }
    r.last = now
    // Số của khung vừa vẽ xong trước đó.
    r.calls = Math.max(r.calls, gl.info.render.calls)
    r.triangles = Math.max(r.triangles, gl.info.render.triangles)
    if (r.elapsed < ms) return invalidate()

    r.done = true
    const long = ms >= 2 * MINUTE
    let passed = 0
    const at = r.deltas.map((d) => (passed += d))
    onDone({
      seconds: r.elapsed / 1000,
      all: frameStats(r.deltas),
      first: long ? frameStats(r.deltas.filter((_, i) => at[i]! <= MINUTE)) : null,
      last: long ? frameStats(r.deltas.filter((_, i) => at[i]! > r.elapsed - MINUTE)) : null,
      calls: r.calls,
      triangles: r.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      dpr: viewport.dpr,
      quality: level.now,
    })
  })
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [invalidate])
  return null
}
