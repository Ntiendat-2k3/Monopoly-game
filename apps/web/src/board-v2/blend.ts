import { finishOf } from './materials'
import type { Part } from './models'

/**
 * Các mảnh sơn trơn (không ảnh, một mặt) chỉ khác nhau màu, độ bóng, ánh kim, màu tự sáng. Ghi những thứ đó vào từng đỉnh thì chúng
 * dùng chung vật liệu `gop`, gộp được vào một lệnh vẽ (CN-17/AC-25). Mảnh loại khác giữ nguyên.
 */
export function dress(part: Part): Part {
  const finish = finishOf(part.material)
  if (!finish) return part
  const count = part.position.length / 3
  const color = new Float32Array(count * 3)
  const gloss = new Float32Array(count * 2)
  const glow = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    for (let e = 0; e < 3; e++) {
      color[i * 3 + e] = part.color[i * 3 + e]! * finish.tint[e]!
      glow[i * 3 + e] = finish.glow[e]!
    }
    gloss[i * 2] = finish.roughness
    gloss[i * 2 + 1] = finish.metalness
  }
  return { ...part, material: 'gop', color, gloss, glow }
}

const join = (arrays: readonly Float32Array[]) => {
  const whole = new Float32Array(arrays.reduce((sum, a) => sum + a.length, 0))
  let at = 0
  for (const a of arrays) {
    whole.set(a, at)
    at += a.length
  }
  return whole
}

/** Gộp mọi mảnh sơn trơn của một mẫu thành một mảnh, đặt cuối; có dưới hai mảnh thì để yên. */
export function blend(parts: readonly Part[]): readonly Part[] {
  const plain = parts.filter((p) => finishOf(p.material))
  if (plain.length < 2) return parts
  const dressed = plain.map(dress)
  const index = new Uint32Array(dressed.reduce((sum, p) => sum + p.index.length, 0))
  let first = 0
  let next = 0
  for (const { position, index: order } of dressed) {
    for (const i of order) index[next++] = i + first
    first += position.length / 3
  }
  const all = (key: 'position' | 'normal' | 'uv' | 'color' | 'gloss' | 'glow') => join(dressed.map((p) => p[key]!))
  return [
    ...parts.filter((p) => !plain.includes(p)),
    { material: 'gop', position: all('position'), normal: all('normal'), uv: all('uv'), color: all('color'), gloss: all('gloss'), glow: all('glow'), index },
  ]
}
