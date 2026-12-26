import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three'

/** Một mảnh của mẫu, theo vật liệu. */
export type Part = {
  material: string
  position: Float32Array
  normal: Float32Array
  uv: Float32Array
  /** Màu đỉnh, tuyến tính */
  color: Float32Array
  index: Uint16Array | Uint32Array
}
export type Models = Record<string, Part[]>

type Entry = { material: string; count: number; indices: number; reach: number; uvReach: number; position: number; normal: number; uv: number; color: number; index: number; wide: boolean }

/** Lá của các mẫu này dựng úp mặt xuống đất nên không bắt nắng: lật pháp tuyến lên. */
const FACE_DOWN = new Set(['sen', 'bui'])

/** Đọc mục `mau` của gói (`art/source/v2/goi.mjs`), đã mở gzip. */
export function readModels(data: ArrayBuffer): Models {
  const size = new DataView(data).getUint32(0, true)
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as Record<string, Entry[]>
  const base = (4 + size + 3) & ~3
  const open = (name: string, m: Entry): Part => {
    const facing = m.material === 'cay' && FACE_DOWN.has(name) ? -1 : 1
    const P = new Int16Array(data, base + m.position, m.count * 4)
    const N = new Int8Array(data, base + m.normal, m.count * 4)
    const U = new Int16Array(data, base + m.uv, m.count * 2)
    const C = m.color < 0 ? null : new Uint8Array(data, base + m.color, m.count * 4)
    const position = new Float32Array(m.count * 3)
    const normal = new Float32Array(m.count * 3)
    const uv = new Float32Array(m.count * 2)
    const color = new Float32Array(m.count * 3)
    for (let i = 0; i < m.count; i++) {
      for (let e = 0; e < 3; e++) {
        position[i * 3 + e] = (P[i * 4 + e]! / 32767) * m.reach
        normal[i * 3 + e] = (facing * N[i * 4 + e]!) / 127
        color[i * 3 + e] = C ? (C[i * 4 + e]! / 255) ** 2 : 1
      }
      uv[i * 2] = (U[i * 2]! / 32767) * m.uvReach
      uv[i * 2 + 1] = (U[i * 2 + 1]! / 32767) * m.uvReach
    }
    return { material: m.material, position, normal, uv, color, index: new (m.wide ? Uint32Array : Uint16Array)(data, base + m.index, m.indices) }
  }
  return Object.fromEntries(Object.entries(index).map(([name, parts]) => [name, parts.map((part) => open(name, part))]))
}

export function toGeometry(part: Omit<Part, 'material'>): BufferGeometry {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(part.position, 3))
  shape.setAttribute('normal', new BufferAttribute(part.normal, 3))
  shape.setAttribute('uv', new BufferAttribute(part.uv, 2))
  shape.setAttribute('color', new BufferAttribute(part.color, 3))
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
    if (paint) for (let i = 0; i < n; i++) paint.toArray().forEach((c, e) => (whole.color[(at + i) * 3 + e]! *= c))
    for (let i = 0; i < part.index.length; i++) whole.index[next + i] = part.index[i]! + at
    at += n
    next += part.index.length
  }
  return toGeometry(whole)
}
