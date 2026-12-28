import { useLayoutEffect, type RefObject } from 'react'
import { useThree } from '@react-three/fiber'
import { BackSide, DoubleSide, FrontSide, MeshDepthMaterial, WebGLRenderTarget, type Camera, type Material, type Mesh, type MeshStandardMaterial, type Object3D, type Scene, type Texture, type WebGLRenderer } from 'three'
import { pause } from '../steps'
import type { Quality } from './look'

/** Mức hình đang vẽ; `Scene` ghi, phần biên dịch ngầm đọc. */
export const level: { now: Quality } = { now: 2 }

/** Trình điều khiển đồ hoạ không báo xong thì cũng thôi chờ: thà khựng một lần còn hơn vật không hiện. */
const GIVE_UP_MS = 2000

/** Vẽ vào ảnh trung gian là một chương trình khác với vẽ ra màn hình (không đổi màu, không chỉnh sáng): biên dịch lúc ảnh này đang được chọn. */
const PICTURE = new WebGLRenderTarget(1, 1)

function start(gl: WebGLRenderer, root: Object3D, camera: Camera, scene: Object3D, picture: boolean) {
  const before = gl.getRenderTarget()
  if (picture) gl.setRenderTarget(PICTURE)
  try {
    // Three chỉ đọc đèn, sương và ảnh phản chiếu của `scene`: vật thường cũng được, khi đó coi như không có gì.
    return gl.compileAsync(root, camera, scene as Scene)
  } finally {
    if (picture) gl.setRenderTarget(before)
  }
}

const SHADOW_SIDE = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide }
/** Giữ lại suốt trang: bỏ đi thì three bỏ luôn chương trình vừa biên dịch. */
const depths = new Map<string, MeshDepthMaterial>()

/**
 * Bóng đổ vẽ bằng vật liệu riêng mà three tự tạo ở khung đầu tiên, `compileAsync` không biết tới. Dựng sẵn vật liệu cùng kiểu
 * (cùng mặt vẽ, cùng cách khoét theo ảnh) thì three dùng lại đúng chương trình đó.
 */
function shadowTwins(root: Object3D): Object3D | null {
  const twins = new Map<string, Object3D>()
  root.traverse((o) => {
    const mesh = o as Mesh & { isInstancedMesh?: boolean; instanceColor?: unknown }
    if (!mesh.isMesh || !mesh.castShadow || Array.isArray(mesh.material)) return
    const { map, alphaMap, alphaTest, side, shadowSide } = mesh.material as MeshStandardMaterial
    const drawn = shadowSide ?? SHADOW_SIDE[side]
    const kind = [drawn, map ? map.channel : '', alphaMap ? alphaMap.channel : '', alphaTest > 0].join()
    let material = mesh.customDepthMaterial
    if (!material) {
      material = depths.get(kind)
      if (!material) depths.set(kind, (material = new MeshDepthMaterial({ side: drawn, map, alphaMap, alphaTest })))
    } else {
      // Vật liệu bóng dùng chung nhận các mục này lúc three vẽ.
      Object.assign(material, { side: drawn, map, alphaMap, alphaTest })
    }
    const key = [mesh.customDepthMaterial ? material.uuid : '', kind, Boolean(mesh.isInstancedMesh), Boolean(mesh.instanceColor)].join()
    if (!twins.has(key)) twins.set(key, Object.create(mesh, { material: { value: material satisfies Material } }) as Object3D)
  })
  if (twins.size === 0) return null
  const each = (visit: (o: Object3D) => void) => twins.forEach((twin) => visit(twin))
  return { traverse: each, traverseVisible: () => {} } as unknown as Object3D
}

/** Ảnh của mọi vật liệu trong `root`, kể cả ảnh gắn thẳng vào shader. */
function picturesOf(gl: WebGLRenderer, root: Object3D): Set<Texture> {
  const found = new Set<Texture>()
  const keep = (value: unknown) => {
    const texture = value as Texture | null
    if (texture?.isTexture && texture.image && !texture.isRenderTargetTexture && texture.version > 0) found.add(texture)
  }
  root.traverse((o) => {
    for (const material of [(o as Mesh).material ?? []].flat()) {
      Object.values(material).forEach(keep)
      const { uniforms } = gl.properties.get(material) as { uniforms?: Record<string, { value: unknown }> }
      for (const uniform of Object.values(uniforms ?? {})) keep(uniform.value)
    }
  })
  return found
}

/** Chép ảnh lên GPU từng tấm: để dồn vào khung đầu tiên thì khung đó đứng hình. Tấm đã chép rồi thì không tốn gì. */
async function upload(gl: WebGLRenderer, root: Object3D) {
  for (const texture of picturesOf(gl, root)) {
    const from = performance.now()
    gl.initTexture(texture)
    if (performance.now() - from > 1) await pause()
  }
}

/**
 * Biên dịch vật liệu của `root` ở luồng của GPU, để lần vẽ đầu tiên không bắt trang đứng chờ (CN-17/AC-15, AC-23).
 * `picture`: sắp vẽ vào ảnh trung gian chứ không ra màn hình.
 */
export async function compileAhead(gl: WebGLRenderer, root: Object3D, camera: Camera, scene: Object3D, picture = false) {
  try {
    const shadows = !picture && gl.shadowMap.enabled ? shadowTwins(root) : null
    const all = [start(gl, root, camera, scene, picture)]
    if (shadows) all.push(start(gl, shadows, camera, scene, true))
    await Promise.race([Promise.all(all), new Promise((resolve) => setTimeout(resolve, GIVE_UP_MS))])
    await upload(gl, root)
  } catch {
    // Không biên dịch trước được thì lúc vẽ three tự biên dịch.
  }
}

/** Mô hình tới sau thì ẩn cho tới khi biên dịch xong, rồi mới hiện (CN-17/AC-15). */
export function useCompiled(ref: RefObject<Object3D | null>, /** Vật còn đang dựng thì cứ ẩn đã */ ready = true) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  // Đổi máy quay không đổi chương trình vẽ: đọc lúc cần, không chạy lại.
  const get = useThree((s) => s.get)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const object = ref.current
    if (!object) return
    let alive = true
    object.visible = false
    if (!ready) return
    void compileAhead(gl, object, get().camera, scene).then(() => {
      if (!alive) return
      object.visible = true
      invalidate()
    })
    return () => {
      alive = false
    }
  }, [ref, gl, scene, get, invalidate, ready])
}
