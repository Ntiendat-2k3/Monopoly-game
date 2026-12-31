import { BufferAttribute, BufferGeometry, Mesh, type Object3D } from 'three'
import pack from '../assets/tet/tet.bin?url'
import { gunzip } from '../board-v2/pack'
import { pause } from '../steps'

/** Bản thường, bản nhẹ cho vật ở xa hay máy yếu, bản xa cho máy yếu lúc nhìn cả bàn. */
type Sizes = readonly BufferGeometry[]
type Stream = 'p' | 'n' | 'c' | 'x' | 'u' | 'i'
/** Số đỉnh, số chỉ mục, tầm xa nhất của đỉnh */
type Entry = readonly [count: number, indices: number, reach: number]

const models = new Map<string, Sizes>()
const family = new Map<BufferGeometry, Sizes>()
let loading: Promise<void> | null = null
/** Đọc liền chừng này thì nhường luồng chính. */
const SLICE_MS = 6
const STEPS = 8191

/** Tải và mở gói mẫu (`art/source/tet/goi.mjs`); gọi nhiều lần chỉ tải một lần, lỗi thì lần sau tải lại. */
export const loadModels = (): Promise<void> =>
  (loading ??= read().catch((err: unknown) => {
    loading = null
    throw err
  }))

async function read() {
  const response = await fetch(pack)
  if (!response.ok) throw new Error(`Không tải được ${pack}: ${response.status}`)
  const data = await gunzip(await response.arrayBuffer())
  const size = new DataView(data).getUint32(0, true)
  const { at, models: entries } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as { at: Record<Stream, number>; models: Record<string, Entry[]> }
  const bytes = new Uint8Array(data, 4 + size)
  /** Trả lại một thành phần của mọi đỉnh: mỗi số là phần chênh so với đỉnh trước. */
  const column = (stream: Stream, count: number, wide: boolean, put: (i: number, n: number) => void) => {
    const low = at[stream]
    at[stream] = low + (wide ? 2 : 1) * count
    let now = 0
    for (let i = 0; i < count; i++) {
      const z = bytes[low + i]! | (wide ? bytes[low + count + i]! << 8 : 0)
      now += (z >>> 1) ^ -(z & 1)
      put(i, now)
    }
  }
  const open = ([count, indices, reach]: Entry) => {
    const position = new Float32Array(count * 3)
    const normal = new Int8Array(count * 4)
    const color = new Uint8Array(count * 4)
    const extra = new Uint8Array(count * 4)
    const uv = new Float32Array(count * 2)
    for (let e = 0; e < 3; e++) column('p', count, true, (i, n) => (position[i * 3 + e] = (n / STEPS) * reach))
    for (let e = 0; e < 3; e++) column('n', count, false, (i, n) => (normal[i * 4 + e] = Math.max(-127, Math.min(127, n * 4))))
    for (let e = 0; e < 4; e++) column('c', count, false, (i, n) => (color[i * 4 + e] = (n * 255) / 127))
    for (let e = 0; e < 3; e++) column('x', count, true, (i, n) => (extra[i * 4 + e] = n))
    for (let e = 0; e < 2; e++) column('u', count, true, (i, n) => (uv[i * 2 + e] = n / 64))
    const index = new Uint16Array(indices)
    const low = at.i
    at.i = low + indices * 2
    let next = 0
    for (let k = 0; k < indices; k++) {
      const back = bytes[low + k]! | (bytes[low + indices + k]! << 8)
      index[k] = next - back
      if (back === 0) next++
    }
    const shape = new BufferGeometry()
    shape.setAttribute('position', new BufferAttribute(position, 3))
    shape.setAttribute('normal', new BufferAttribute(normal, 4, true))
    shape.setAttribute('aC', new BufferAttribute(color, 4, true))
    shape.setAttribute('aX', new BufferAttribute(extra, 4))
    shape.setAttribute('aT', new BufferAttribute(uv, 2))
    shape.setIndex(new BufferAttribute(index, 1))
    return shape
  }
  let from = performance.now()
  for (const [name, sizes] of Object.entries(entries)) {
    const made = sizes.map(open)
    models.set(name, made)
    for (const shape of made) family.set(shape, made)
    if (performance.now() - from < SLICE_MS) continue
    await pause()
    from = performance.now()
  }
}

/** Đổi các vật dưới `root` giữa bản đang dùng và bản nhẹ hơn một bậc. Nhìn cả bàn thì vật nào cũng nhỏ, không thấy khác. */
export function thinner(root: Object3D): (thin: boolean) => void {
  const pairs: [Mesh, BufferGeometry, BufferGeometry][] = []
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const sizes = family.get(o.geometry)
    if (sizes) pairs.push([o, o.geometry, sizes[Math.min(sizes.length - 1, sizes.indexOf(o.geometry) + 1)]!])
  })
  let now = false
  return (thin) => {
    if (thin === now) return
    now = thin
    for (const [mesh, near, far] of pairs) mesh.geometry = thin ? far : near
  }
}

/** Một mẫu đã tải; `light` là bản ít tam giác. */
export function model(name: string, light = false): BufferGeometry {
  const found = models.get(name)
  if (!found) throw new Error(`Chưa có mẫu ${name}`)
  return found[light ? 1 : 0]!
}
