import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three'
import { pause } from '../steps'

/** Một mảnh của mẫu, theo vật liệu. */
export type Part = {
  material: string
  position: Float32Array
  normal: Float32Array
  uv: Float32Array
  /** Màu đỉnh, tuyến tính */
  color: Float32Array
  /** Của mảnh đã `dress`: độ nhám, ánh kim */
  gloss?: Float32Array
  /** Của mảnh đã `dress`: màu tự sáng */
  glow?: Float32Array
  index: Uint16Array | Uint32Array
}
export type Models = Record<string, Part[]>

type Entry = { material: string; count: number; indices: number; reach: number; uvStep: number; color: boolean }
type Stream = 'p' | 'n' | 'u' | 'c' | 'i'

/** Lá của các mẫu này dựng úp mặt xuống đất nên không bắt nắng: lật pháp tuyến lên. */
const FACE_DOWN = new Set(['sen', 'bui'])
/** Đọc liền chừng này thì nhường luồng chính. */
const SLICE_MS = 6

/** Đọc mục `mau` của gói (`art/source/v2/goi.mjs`), đã mở gzip. Đọc từng mẫu, giữa chừng nhường cho cú chạm đang chờ. */
export async function readModels(data: ArrayBuffer): Promise<Models> {
  const size = new DataView(data).getUint32(0, true)
  const { at, models } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as { at: Record<Stream, number>; models: Record<string, Entry[]> }
  const bytes = new Uint8Array(data, 4 + size)
  /** Trả lại một thành phần của mọi đỉnh: byte thấp rồi byte cao, mỗi số là phần chênh so với đỉnh trước. */
  const column = (stream: Stream, count: number, out: Float32Array, first: number, stride: number, value: (n: number) => number) => {
    const low = at[stream]
    const high = low + count
    at[stream] = high + count
    let now = 0
    for (let i = 0; i < count; i++) {
      const z = bytes[low + i]! | (bytes[high + i]! << 8)
      now += (z >>> 1) ^ -(z & 1)
      out[first + i * stride] = value(now)
    }
  }
  const open = (name: string, m: Entry): Part => {
    const facing = m.material === 'cay' && FACE_DOWN.has(name) ? -1 : 1
    const position = new Float32Array(m.count * 3)
    const normal = new Float32Array(m.count * 3)
    const uv = new Float32Array(m.count * 2)
    const color = new Float32Array(m.count * 3)
    for (let e = 0; e < 3; e++) column('p', m.count, position, e, 3, (n) => (n / 16383) * m.reach)
    for (let e = 0; e < 3; e++) column('n', m.count, normal, e, 3, (n) => (facing * n) / 127)
    for (let e = 0; e < 2; e++) column('u', m.count, uv, e, 2, (n) => n * m.uvStep)
    if (m.color) for (let e = 0; e < 3; e++) column('c', m.count, color, e, 3, (n) => (n / 255) ** 2)
    else color.fill(1)
    const index = new Uint16Array(m.indices)
    const low = at.i
    const high = low + m.indices
    at.i = high + m.indices
    // 0 là đỉnh mới, còn lại là lùi về đỉnh đã có.
    let next = 0
    for (let k = 0; k < m.indices; k++) {
      const back = bytes[low + k]! | (bytes[high + k]! << 8)
      index[k] = next - back
      if (back === 0) next++
    }
    return { material: m.material, position, normal, uv, color, index }
  }
  const read: Models = {}
  let from = performance.now()
  for (const [name, parts] of Object.entries(models)) {
    read[name] = parts.map((part) => open(name, part))
    if (performance.now() - from < SLICE_MS) continue
    await pause()
    from = performance.now()
  }
  return read
}

export function toGeometry(part: Omit<Part, 'material'>): BufferGeometry {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(part.position, 3))
  shape.setAttribute('normal', new BufferAttribute(part.normal, 3))
  shape.setAttribute('uv', new BufferAttribute(part.uv, 2))
  shape.setAttribute('color', new BufferAttribute(part.color, 3))
  if (part.gloss) shape.setAttribute('aGloss', new BufferAttribute(part.gloss, 2))
  if (part.glow) shape.setAttribute('aGlow', new BufferAttribute(part.glow, 3))
  shape.setIndex(new BufferAttribute(part.index, 1))
  return shape
}

/** Gộp nhiều mảnh cùng vật liệu, mỗi mảnh một chỗ đứng và một màu nhuộm nếu có, thành một hình: một lệnh vẽ. */
export function merge(items: readonly (readonly [Part, Matrix4, Color?])[]): BufferGeometry {
  const count = items.reduce((sum, [p]) => sum + p.position.length / 3, 0)
  const whole = {
    position: new Float32Array(count * 3),
    normal: new Float32Array(count * 3),
    uv: new Float32Array(count * 2),
    color: new Float32Array(count * 3),
    // Các mảnh gộp chung cùng một vật liệu nên cùng có hoặc cùng không.
    ...(items[0]?.[0].gloss && { gloss: new Float32Array(count * 2), glow: new Float32Array(count * 3) }),
    index: new Uint32Array(items.reduce((sum, [p]) => sum + p.index.length, 0)),
  }
  const v = new Vector3()
  let at = 0
  let next = 0
  for (const [part, place, paint] of items) {
    const n = part.position.length / 3
    for (let i = 0; i < n; i++) {
      v.fromArray(part.position, i * 3).applyMatrix4(place).toArray(whole.position, (at + i) * 3)
      v.fromArray(part.normal, i * 3).transformDirection(place).toArray(whole.normal, (at + i) * 3)
    }
    whole.uv.set(part.uv, at * 2)
    whole.color.set(part.color, at * 3)
    if (part.gloss) whole.gloss?.set(part.gloss, at * 2)
    if (part.glow) whole.glow?.set(part.glow, at * 3)
    if (paint) for (let i = 0; i < n; i++) paint.toArray().forEach((c, e) => (whole.color[(at + i) * 3 + e]! *= c))
    for (let i = 0; i < part.index.length; i++) whole.index[next + i] = part.index[i]! + at
    at += n
    next += part.index.length
  }
  return toGeometry(whole)
}
