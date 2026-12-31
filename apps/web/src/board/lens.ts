import { MathUtils, Vector3, type Camera, type OrthographicCamera } from 'three'
import { DICE_SPOT, NEST_SPOT } from './layout'
import { lake } from './lake'
import { eyeFor, shotFor } from './View'

/*
 * Máy phối cảnh cho các cảnh diễn (đảo bay CN-41, map Tết CN-42). Lúc chơi thì ống kính hẹp, khung hình giống hệt máy của bàn (`View`);
 * lúc diễn thì mở rộng ra, nên chuyển từ máy này sang máy kia không giật.
 */

/** Nhìn từ hướng nào, vào đâu, thấy trọn khoảng cao bao nhiêu, ống kính mở bao nhiêu độ, lệch khung bao nhiêu điểm ảnh. */
export type Shot = { eye: Vector3; at: Vector3; size: number; fov: number; x: number; y: number }
export const D = Math.PI / 180
export const NARROW = 12
export const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const from = (azimuth: number, up: number) => V(Math.cos(azimuth) * Math.cos(up), Math.sin(up), Math.sin(azimuth) * Math.cos(up))
export const make = (eye: Vector3, at: Vector3, wide: number, high: number, fov: number, w: number, h: number): Shot => ({ eye, at, size: Math.max(high, (wide * h) / w), fov, x: 0, y: 0 })
const mix = MathUtils.lerp
export const blend = (a: Shot, b: Shot, k: number): Shot => ({ eye: a.eye.clone().lerp(b.eye, k).normalize(), at: a.at.clone().lerp(b.at, k), size: mix(a.size, b.size, k), fov: mix(a.fov, b.fov, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) })
export const away = (s: Shot) => s.size / (2 * Math.tan((s.fov * D) / 2))

/** Khung hình của bàn cho `focus`, đổi sang ống kính hẹp. */
export function play(focus: number | null, w: number, h: number): Shot {
  const spot = focus === NEST_SPOT ? null : focus
  const s = shotFor(w, h, spot)
  return { eye: V(...eyeFor(w, h, spot)).normalize(), at: V(s.x, spot === DICE_SPOT ? lake.aloft : 0, s.z), size: h / s.zoom, fov: NARROW, x: s.shiftX, y: s.shiftY }
}
/** Máy của bàn lúc sắp nhường chỗ: máy phối cảnh bắt đầu từ đúng khung đó. */
export function taken(camera: Camera, target: Vector3 | undefined, h: number): Shot | null {
  const ortho = camera as OrthographicCamera
  if (!ortho.isOrthographicCamera || !target) return null
  const { view } = ortho
  return { eye: ortho.position.clone().sub(target).normalize(), at: target.clone(), size: h / ortho.zoom, fov: NARROW, x: -(view?.offsetX ?? 0), y: -(view?.offsetY ?? 0) }
}

