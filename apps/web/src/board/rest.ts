import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Matrix4 } from 'three'

/** Máy đứng yên chừng này thì coi là đã dừng. */
const REST_MS = 120

/** Lúc gần nhất có vật đang chuyển động trên bàn (quân đi, cốc xóc, nhà mọc); ai làm vật chuyển động thì gọi `moved`. */
let movedAt = -Infinity
export const moved = () => {
  movedAt = performance.now()
}
export const lastMove = () => movedAt

/** `tick`: khung sắp vẽ chỉ để sóng và mây nhúc nhích, không có gì khác đòi vẽ. */
export const idle = { tick: false }
/** Ở nhịp nền thì bóng chỉ dựng lại thưa: đủ bắt kịp thứ vừa đổi mà không tốn thêm. */
const IDLE_SHADOW_MS = 600
/** Có vật đang chuyển động thì bóng dựng cách khung: mắt không nhận ra, mà nửa số khung khỏi vẽ cả bàn lần thứ hai. */
const MOVING_SHADOW_MS = 30

/**
 * Bóng đổ là ảnh nhìn từ phía đèn: chỉ camera bay hay xoay thì ảnh đó không đổi, nên giữ lại khung trước. Mặc định vẫn dựng lại,
 * chỉ bỏ qua khi biết chắc riêng camera đang chuyển động; dừng rồi thì dựng lại một lần cho khớp mọi thứ vừa tới.
 */
export function ShadowCache() {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const last = useRef(new Matrix4())
  const timer = useRef(0)
  const drawn = useRef(0)
  /** Khung ngay trước đã dựng bóng */
  const fresh = useRef(false)
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => {
      gl.shadowMap.autoUpdate = true
      clearTimeout(timer.current)
    }
  }, [gl])
  useFrame(({ camera }) => {
    camera.updateMatrixWorld()
    const flying = !last.current.equals(camera.matrixWorld)
    last.current.copy(camera.matrixWorld)
    const now = performance.now()
    const quiet = idle.tick && !flying && now - movedAt >= REST_MS
    const again = fresh.current
    fresh.current = false
    if (quiet && now - drawn.current < IDLE_SHADOW_MS) return
    // Máy chậm thì khoảng cách theo giờ không đủ: luôn chừa ít nhất một khung không dựng bóng.
    if ((!flying || now - movedAt < REST_MS) && !again && now - drawn.current >= MOVING_SHADOW_MS) {
      drawn.current = now
      fresh.current = true
      gl.shadowMap.needsUpdate = true
      return
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(invalidate, REST_MS)
  })
  return null
}

/** Gọi `place` khi góc nhìn hay cỡ khung vừa đổi và đã đứng yên, không gọi ở từng khung. */
export function useSettled(place: () => void) {
  const last = useRef('')
  const timer = useRef(0)
  const latest = useRef(place)
  useEffect(() => {
    latest.current = place
  })
  useEffect(() => () => clearTimeout(timer.current), [])
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld()
    const now = `${size.width},${size.height},${camera.projectionMatrix.elements.join()},${camera.matrixWorld.elements.join()}`
    if (now === last.current) return
    const first = last.current === ''
    last.current = now
    clearTimeout(timer.current)
    if (first) latest.current()
    else timer.current = window.setTimeout(() => latest.current(), REST_MS)
  })
}
