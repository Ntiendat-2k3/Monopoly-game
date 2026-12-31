// Giảm tam giác rồi gói mẫu map Tết. Chạy ở gốc repo, sau `xuat.py`: node art/source/tet/goi.mjs
// Khuôn (nén gzip cả tệp): uint32 độ dài JSON, JSON {at, models}, rồi các luồng số. Đọc lại ở `apps/web/src/board-tet/models.ts`.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'

const three = createRequire(resolve('apps/web/package.json'))
const { MeshoptSimplifier } = await import(pathToFileURL(three.resolve('three/examples/jsm/libs/meshopt_simplifier.module.js')))
await MeshoptSimplifier.ready

/** Giữ lại mấy phần tam giác của mẫu Blender: bản thường, và bản nhẹ cho vật ở xa hay máy yếu. Bản thứ ba, bản xa, giữ `AFAR` của bản nhẹ. */
const KEEP = {
  dinh: [0.62, 0.3], cotden: [0.42, 0.2], trubieu: [0.6, 0.3], trubieu2: [0.6, 0.3], lu: [0.7, 0.35],
  nhanho: [0.7, 0.35], nha: [0.55, 0.26],
  dao: [0.36, 0.15], mai: [0.36, 0.15], quat: [0.42, 0.18], da: [0.36, 0.16], neu: [0.6, 0.3], chau: [0.4, 0.2],
  ng: [0.62, 0.36], ngoi: [0.62, 0.34], ngtrong: [0.62, 0.36], ngkieu: [0.55, 0.32], den: [0.62, 0.34],
  lan: [0.56, 0.2], su: [0.52, 0.2], xanh: [0.56, 0.22], rongdau: [0.8, 0.4], rongham: [0.8, 0.4],
  banh: [0.3, 0.14], dua: [0.3, 0.14], phao: [0.4, 0.4], thuydinh: [0.5, 0.2], kehoa: [0.36, 0.16], truden: [0.5, 0.26], lancan: [0.5, 0.26],
  mo: [0.5, 0.25], mamco: [0.6, 0.3], kieu: [0.7, 0.35], sap: [0.5, 0.22], nguqua: [0.7, 0.4], hoadang: [1, 0.7], choi: [1, 1],
}
const OTHERS = [0.6, 0.3]
const kindOf = (table, name) => table[name] ?? table[name.replace(/\d+$/, '')]
/** Bản xa: máy yếu nhìn cả bàn, mỗi vật chỉ vài chục điểm ảnh. */
const AFAR = 0.36
const FAR = { phao: 0.4, kehoa: 0.14, cohoi: 0.3, dinh: 0.2, thuydinh: 0.1, lan: 0.12, su: 0.11, xanh: 0.12, chau: 0.07, den: 0.09, ng: 0.17, ngoi: 0.17, ngtrong: 0.17, ngkieu: 0.17, nhanho: 0.14 }
const keepOf = (name) => {
  const two = kindOf(KEEP, name) ?? OTHERS
  return [...two, kindOf(FAR, name) ?? two[1] * AFAR]
}

/** Số ghi ở đỉnh thứ ba của `aX`: 3 là lá, hoa rời; 9 là lông lân. Mỗi chiếc là một mảnh riêng, gộp đỉnh không được. */
const LOOSE = new Set([3, 9])
const LOOSE_MAX = 8

const DIR = 'art/export/tet/'
const STRIDE = 24

/** Một mẫu của `xuat.py`: 24 byte mỗi đỉnh. */
function open(raw, m) {
  const at = (Type, from, length) => new Type(raw.buffer.slice(raw.byteOffset + from, raw.byteOffset + from + length))
  const s16 = at(Int16Array, m.v, m.nv * STRIDE)
  const s8 = at(Int8Array, m.v, m.nv * STRIDE)
  const u8 = at(Uint8Array, m.v, m.nv * STRIDE)
  const index = Uint32Array.from(m.nv > 65535 ? at(Uint32Array, m.i, m.ni * 4) : at(Uint16Array, m.i, m.ni * 2))
  const pick = (from, width, step, first) => Float32Array.from({ length: m.nv * width }, (_, i) => from[Math.floor(i / width) * step + first + (i % width)])
  return { p: pick(s16, 3, 12, 0).map((v) => v * m.k), n: pick(s8, 3, 24, 8), c: pick(u8, 4, 24, 12), x: pick(u8, 3, 24, 16), u: pick(s16, 2, 12, 10), index }
}

/** Mỗi tam giác thuộc mảnh rời nào, gộp theo chỗ đứng của đỉnh. */
function pieces({ p, index }) {
  const first = new Map()
  const same = Array.from({ length: p.length / 3 }, (_, i) => {
    const key = `${p[i * 3]},${p[i * 3 + 1]},${p[i * 3 + 2]}`
    if (!first.has(key)) first.set(key, i)
    return first.get(key)
  })
  const up = same.map((_, i) => i)
  const root = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]]
    return i
  }
  for (let t = 0; t < index.length; t += 3) for (const k of [1, 2]) up[root(same[index[t]])] = root(same[index[t + k]])
  const found = new Map()
  for (let t = 0; t < index.length; t += 3) {
    const r = root(same[index[t]])
    if (!found.has(r)) found.set(r, [])
    found.get(r).push(t)
  }
  return [...found.values()]
}

/** Gộp cạnh được lệch hình tới đâu, và mảnh nhỏ cỡ nào thì bỏ, so với cỡ của cả mẫu: bản thường, bản nhẹ, bản xa. */
const SLACK = [0.012, 0.03, 0.06]
const CRUMB = [0.022, 0.05, 0.06]
/** Mẫu mà mảnh nhỏ hay dáng tròn làm nên hình: bản nhẹ bỏ mảnh và lệch hình ít hơn. */
const FINE = { phao: [0, 0.012], teu: [0.02, 0.012], cotden: [0.022, 0.016], den: [0.022, 0.02], ng: [0.03, 0.018], ngoi: [0.03, 0.018], ngtrong: [0.03, 0.018], ngkieu: [0.03, 0.018] }
/** Bản xa của mẫu toàn hộp rời, gộp cạnh không ăn thua: bỏ mảnh to hơn. Nhà thì ngược lại, phải giữ cửa. */
const SMALL = { phao: [0, 0.012], kehoa: [0.05, 0.012], cohoi: [0.02, 0.012], chau: [0.2, 0.1], banh: [0.27, 0.16], lancan: [0.34, 0.08], sap: [0.04, 0.02], nhanho: [0.3, 0.05], nha: [0.1, 0.05], noi: [0.2, 0.06], trubieu: [0.1, 0.05], cotden: [0.06, 0.03], dinh: [0.09, 0.05], thuydinh: [0.09, 0.05], sen: [0.12, 0.08], den: [0.06, 0.06], quat: [0.1, 0.06] }

/** Lá, lông: bớt chiếc rồi nới to những chiếc còn lại, tán vẫn đầy. Phần liền khối: bỏ mảnh vụn, rồi gộp cạnh. */
function lighten(mesh, keep, crumb, slack, flags = []) {
  const { p, n, c, index } = mesh
  if (keep >= 1) return mesh
  const reach = (corners) => {
    const [lo, hi] = [[9e9, 9e9, 9e9], [-9e9, -9e9, -9e9]]
    for (const v of corners) for (const e of [0, 1, 2]) [lo[e], hi[e]] = [Math.min(lo[e], p[v * 3 + e]), Math.max(hi[e], p[v * 3 + e])]
    return Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
  }
  const whole = reach(index)
  const solid = []
  const loose = []
  for (const piece of pieces(mesh)) (piece.length <= LOOSE_MAX && LOOSE.has(mesh.x[index[piece[0]] * 3 + 2]) ? loose : solid).push(piece)
  const out = { ...mesh, p: p.slice() }
  const grow = Math.min(1.75, keep ** -0.42)
  const left = []
  let owed = 0
  for (const piece of loose) {
    owed += keep
    if (owed < 1) continue
    owed -= 1
    const corners = [...new Set(piece.flatMap((t) => [index[t], index[t + 1], index[t + 2]]))]
    const mid = [0, 1, 2].map((e) => corners.reduce((s, v) => s + p[v * 3 + e], 0) / corners.length)
    for (const v of corners) for (const e of [0, 1, 2]) out.p[v * 3 + e] = mid[e] + (p[v * 3 + e] - mid[e]) * grow
    for (const t of piece) left.push(index[t], index[t + 1], index[t + 2])
  }
  const big = solid.filter((piece) => reach(piece.flatMap((t) => [index[t], index[t + 1], index[t + 2]])) > crumb * whole)
  const body = Uint32Array.from(big.flatMap((piece) => piece.flatMap((t) => [index[t], index[t + 1], index[t + 2]])))
  if (body.length > 0) {
    const count = p.length / 3
    const traits = new Float32Array(count * 6)
    for (let i = 0; i < count; i++) for (let e = 0; e < 3; e++) {
      traits[i * 6 + e] = n[i * 3 + e] / 127
      traits[i * 6 + 3 + e] = c[i * 4 + e] / 255
    }
    const target = Math.max(3, Math.floor((body.length * keep) / 3) * 3)
    const [now] = MeshoptSimplifier.simplifyWithAttributes(body, p, 3, traits, 6, [0.25, 0.25, 0.25, 0.6, 0.6, 0.6], null, target, slack, flags)
    for (const v of now) left.push(v)
  }
  return { ...out, index: Uint32Array.from(left) }
}

const zigzag = (v) => ((v << 1) ^ (v >> 31)) >>> 0
const streams = { p: [], n: [], c: [], x: [], u: [], i: [] }
/** Mỗi thành phần chỉ ghi phần chênh so với đỉnh trước, byte thấp và byte cao để riêng: gzip nhỏ hơn hẳn ghi thẳng. */
function put(name, order, values, width, bytes) {
  for (let e = 0; e < width; e++) {
    const planes = Array.from({ length: bytes }, () => Buffer.alloc(order.length))
    let before = 0
    order.forEach((v, k) => {
      const now = values[v * width + e]
      const z = zigzag(now - before)
      if (z >= 2 ** (8 * bytes)) throw new Error('chênh quá lớn')
      planes.forEach((plane, b) => (plane[k] = (z >>> (8 * b)) & 255))
      before = now
    })
    streams[name].push(...planes)
  }
}

/** Bước của vị trí: 13 bit là đủ, mẫu to nhất trên màn hình chừng nửa màn. */
const STEPS = 8191
function store(mesh) {
  const { index } = mesh
  let reach = 1e-6
  for (const v of index) for (let e = 0; e < 3; e++) reach = Math.max(reach, Math.abs(mesh.p[v * 3 + e]))
  const P = Int32Array.from(mesh.p, (v) => Math.round((v / reach) * STEPS))
  // Pháp tuyến 6 bit, màu 7 bit: mắt không thấy khác mà gói nhỏ đi.
  const N = Int32Array.from(mesh.n, (v) => Math.round(v / 4))
  const C = Int32Array.from(mesh.c, (v) => Math.round((v / 255) * 127))
  const X = Int32Array.from(mesh.x)
  // Chỉ ngói, gạch mới đọc uv.
  const U = Int32Array.from(mesh.u, (v, i) => ([1, 2, 6].includes(mesh.x[(i >> 1) * 3 + 2]) ? Math.round(v / 4) : 0))
  const seen = new Map()
  const order = []
  const corners = Array.from(index, (i) => {
    const key = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], C[i * 4], C[i * 4 + 1], C[i * 4 + 2], C[i * 4 + 3], X[i * 3], X[i * 3 + 1], X[i * 3 + 2], U[i * 2], U[i * 2 + 1]].join()
    if (!seen.has(key)) seen.set(key, order.push(i) - 1)
    return seen.get(key)
  })
  if (order.length >= 65536) throw new Error('quá nhiều đỉnh')
  put('p', order, P, 3, 2)
  put('n', order, N, 3, 1)
  put('c', order, C, 4, 1)
  put('x', order, X, 3, 2)
  put('u', order, U, 2, 2)
  const back = [Buffer.alloc(corners.length), Buffer.alloc(corners.length)]
  let next = 0
  corners.forEach((v, k) => {
    back[0][k] = (next - v) & 255
    back[1][k] = (next - v) >> 8
    if (v === next) next++
  })
  streams.i.push(...back)
  return [order.length, corners.length, Number(reach.toPrecision(6))]
}

const models = {}
const rows = []
for (const file of readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()) {
  const raw = readFileSync(DIR + file.replace('.json', '.bin'))
  for (const [name, m] of Object.entries(JSON.parse(readFileSync(DIR + file, 'utf8')))) {
    const mesh = open(raw, m)
    const sizes = keepOf(name).map((keep, kind) => {
      const [crumb, slack] = (kind === 1 && kindOf(FINE, name)) || (kind === 2 && kindOf(SMALL, name)) || [CRUMB[kind], SLACK[kind]]
      // Bản xa còn được bỏ hẳn mảnh rời nhỏ hơn độ lệch cho phép.
      return store(lighten(mesh, keep, crumb, slack, kind === 2 ? ['Prune'] : []))
    })
    models[name] = sizes
    rows.push([name, m.ni / 3, ...sizes.map((s) => s[1] / 3)])
  }
}
const at = {}
let end = 0
const data = Object.entries(streams).map(([name, parts]) => {
  at[name] = end
  const whole = Buffer.concat(parts)
  end += whole.length
  return whole
})
const head = Buffer.from(JSON.stringify({ at, models }))
const size = Buffer.alloc(4)
size.writeUInt32LE(head.length)
const packed = gzipSync(Buffer.concat([size, head, ...data]), { level: 9 })
mkdirSync('apps/web/src/assets/tet', { recursive: true })
writeFileSync('apps/web/src/assets/tet/tet.bin', packed)
console.log('mẫu'.padEnd(12), 'Blender'.padStart(8), 'thường'.padStart(8), 'nhẹ'.padStart(8), 'xa'.padStart(8))
for (const [name, ...n] of rows) console.log(name.padEnd(12), ...n.map((v) => String(v).padStart(8)))
console.log(rows.length, 'mẫu,', (packed.length / 1e6).toFixed(2), 'MB')
