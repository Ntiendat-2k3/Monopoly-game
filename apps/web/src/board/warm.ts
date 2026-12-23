import { useLayoutEffect, type RefObject } from 'react'
import { useThree } from '@react-three/fiber'
import { HalfFloatType, WebGLRenderTarget, type Camera, type Object3D, type Scene, type WebGLRenderer } from 'three'
import type { Quality } from './look'

/** Mức hình đang vẽ; `Scene` ghi, phần biên dịch ngầm đọc. */
export const level: { now: Quality; composed: boolean } = { now: 2, composed: true }

/** Trình điều khiển đồ hoạ không báo xong thì cũng thôi chờ: thà khựng một lần còn hơn vật không hiện. */
const GIVE_UP_MS = 2000

/** Biên dịch vật liệu của `root` ở luồng của GPU, để lần vẽ đầu tiên không bắt trang đứng chờ. */
export async function compileAhead(gl: WebGLRenderer, root: Object3D, camera: Camera, scene: Scene, toScreen = !level.composed) {
  // Có quầng sáng thì cả phiên vẽ vào ảnh trung gian, vật liệu biên dịch kiểu khác: đặt đúng chỗ vẽ trước.
  const target = !toScreen ? new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }) : null
  const before = gl.getRenderTarget()
  try {
    gl.setRenderTarget(target)
    const compiled = gl.compileAsync(root, camera, scene)
    gl.setRenderTarget(before)
    await Promise.race([compiled, new Promise((resolve) => setTimeout(resolve, GIVE_UP_MS))])
  } catch {
    // Không biên dịch trước được thì lúc vẽ three tự biên dịch.
  } finally {
    target?.dispose()
  }
}

/** Mô hình tới sau thì ẩn cho tới khi biên dịch xong, rồi mới hiện (CN-17/AC-15). */
export function useCompiled(ref: RefObject<Object3D | null>) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const object = ref.current
    if (!object) return
    let alive = true
    object.visible = false
    void compileAhead(gl, object, camera, scene).then(() => {
      if (!alive) return
      object.visible = true
      invalidate()
    })
    return () => {
      alive = false
    }
  }, [ref, gl, scene, camera, invalidate])
}
