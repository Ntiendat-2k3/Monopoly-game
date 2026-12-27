import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, IcosahedronGeometry, Shape, ShapeGeometry, SphereGeometry, TorusGeometry } from 'three'
import { RAFTS } from './layout'
import { Kit, palm, tree } from './townShape'

/*
 * Hòn đảo mang cả bàn (thay khung gỗ): cỏ quanh phố, bãi cát thoải xuống nước, đồ ngoài bãi và vài đảo nhỏ. Đường bờ là một hàm
 * chung với shader mặt nước (`COAST_GLSL`), nên bọt sóng luôn ôm đúng bờ.
 */

export const WATER_Y = -0.3
const HALF = 7.95
const ROUND = 3.1
/** Mép trong khớp bãi cỏ của thị trấn. */
const INNER = 4.46
/** Vỉa hè lát dưới 40 ô. */
const PLAZA = 6.14
const TAU = Math.PI * 2

/** Đảo nhỏ ngoài khơi: x, z, bán kính bờ. */
export const ISLETS = [[-10.6, -6.4, 1.15], [9.4, -9.6, 1.35], [-9.8, 9.3, 0.95]] as const

/** Khung vuông bo góc của đảo, chưa có chỗ lồi lõm. */
function frame(x: number, z: number): number {
  const qx = Math.abs(x) - (HALF - ROUND)
  const qz = Math.abs(z) - (HALF - ROUND)
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - ROUND
}
/** Bờ lồi ra bao nhiêu ở mỗi góc. */
const bulge = (a: number) => 0.2 * Math.sin(a * 3 + 1) + 0.14 * Math.sin(a * 5 + 2.3) + 0.07 * Math.sin(a * 11)

/** Cách bờ bao xa: âm là trên đảo, dương là ngoài nước. */
export const coast = (x: number, z: number): number => frame(x, z) - bulge(Math.atan2(z, x))

/** Như `coast` cho nhiều điểm trên cùng một tia: chỗ lồi lõm chỉ phụ thuộc góc nên tính một lần. */
export function coastAlong(angle: number): (r: number) => number {
  const [x, z, out] = [Math.cos(angle), Math.sin(angle), bulge(angle)]
  return (r) => frame(x * r, z * r) - out
}

export const COAST_GLSL = /* glsl */ `
float coast(vec2 p) {
  vec2 q = abs(p) - vec2(${(HALF - ROUND).toFixed(3)});
  float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${ROUND.toFixed(3)};
  float a = atan(p.y, p.x);
  float d = box - 0.2 * sin(a * 3.0 + 1.0) - 0.14 * sin(a * 5.0 + 2.3) - 0.07 * sin(a * 11.0);
  ${ISLETS.map(([x, z, r]) => `d = min(d, length(p - vec2(${x.toFixed(2)}, ${z.toFixed(2)})) - ${r.toFixed(2)});`).join('\n  ')}
  return d;
}`

const RAYS = 192
type Edge = (angle: number) => { r: number; y: number }

/** Dải khép kín giữa hai đường bao. */
function band(k: Kit, inner: Edge, outer: Edge, color: string) {
  const p: number[] = []
  const at = (edge: Edge, i: number) => {
    const a = (i / RAYS) * TAU
    const { r, y } = edge(a)
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }
  for (let i = 0; i < RAYS; i++) {
    const [a, b, c, d] = [at(inner, i), at(inner, i + 1), at(outer, i), at(outer, i + 1)] as const
    p.push(...a, ...b, ...c, ...b, ...d, ...c)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  k.put(g, color)
}

const square = (half: number, y: number): Edge => (a) => ({ r: half / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), y })

/** Đường cách bờ `d`, cao `y`. */
function along(d: number, y: number): Edge {
  const rs = Array.from({ length: RAYS + 1 }, (_, i) => {
    const a = (i / RAYS) * TAU
    let lo = 5
    let hi = 14
    for (let n = 0; n < 24; n++) {
      const mid = (lo + hi) / 2
      if (coast(Math.cos(a) * mid, Math.sin(a) * mid) < d) lo = mid
      else hi = mid
    }
    return lo
  })
  return (a) => ({ r: rs[Math.round((a / TAU) * RAYS)]!, y })
}

function land(k: Kit) {
  band(k, square(INNER, -0.012), square(PLAZA, -0.012), '#E9D3A6')
  band(k, square(PLAZA, -0.012), square(PLAZA + 0.07, 0.03), '#FFF6E6')
  band(k, square(PLAZA + 0.07, 0.03), along(-1.02, -0.005), '#8CCB6C')
  band(k, along(-1.02, -0.005), along(-0.9, -0.04), '#6DB559')
  band(k, along(-0.9, -0.04), along(-0.28, -0.18), '#FBE7B4')
  band(k, along(-0.28, -0.18), along(0.05, WATER_Y - 0.02), '#EBCF94')
  band(k, along(0.05, WATER_Y - 0.02), along(0.7, -0.75), '#D8BC84')
}

/** Ô che nắng và ghế nằm. */
function lounger(k: Kit, x: number, z: number, turn: number, color: string) {
  k.at(x, z, turn, 1, () => {
    k.pole(0.014, 0.014, 0.44, '#8A5A3C', 0, -0.12, 0, 5)
    for (let i = 0; i < 8; i++) k.put(new ConeGeometry(0.31, 0.13, 1, 1, false, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? color : '#FFF6E6', 0, 0.36, 0)
    for (const s of [-1, 1]) {
      k.box(0.13, 0.035, 0.34, '#FFFDF6', s * 0.2, -0.08, 0.1)
      k.box(0.13, 0.03, 0.17, color, s * 0.2, -0.045, -0.1, 0.6)
    }
  })
}

function rock(k: Kit, x: number, y: number, z: number, size: number, color = '#A79FBC') {
  k.put(new IcosahedronGeometry(size, 0), color, x, y, z, x, z, 0.4)
}

/** Hải đăng trên mỏm đá ở góc sau bên trái. */
function lighthouse(k: Kit) {
  k.at(-7.05, -6.95, 0.6, 1.25, () => {
    for (const [x, z, s] of [[-0.32, 0.1, 0.24], [0.28, 0.24, 0.2], [0.1, -0.3, 0.26], [-0.2, -0.25, 0.2], [0.38, -0.1, 0.16]] as const) rock(k, x, -0.06, z, s)
    k.pole(0.3, 0.36, 0.1, '#D3C9E2', 0, 0.02, 0, 12)
    for (let i = 0; i < 5; i++) k.pole(0.2 - i * 0.017, 0.217 - i * 0.017, 0.25, i % 2 ? '#F0495A' : '#FFFDF6', 0, 0.12 + i * 0.25, 0, 12)
    k.pole(0.19, 0.19, 0.035, '#5A4B86', 0, 1.37, 0, 12)
    k.pole(0.1, 0.1, 0.17, '#FFE27A', 0, 1.4, 0, 8)
    k.put(new ConeGeometry(0.17, 0.16, 10), '#F0495A', 0, 1.65, 0)
    k.box(0.1, 0.16, 0.03, '#5A4B86', 0, 0.12, 0.21)
  })
}

/** Cầu tàu ở cạnh trước, đi ra nước. */
function pier(k: Kit) {
  k.at(-3.6, 7.1, 0, 1, () => {
    for (let i = 0; i < 13; i++) k.box(0.62, 0.035, 0.15, i % 2 ? '#C98A58' : '#D89B68', 0, -0.08, i * 0.17)
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.pole(0.035, 0.035, 0.62, '#8A5A3C', s * 0.31, -0.55, 0.1 + i * 0.63, 6)
    k.box(1.3, 0.035, 0.5, '#D89B68', 0, -0.081, 2.4)
    for (const s of [-1, 1]) k.pole(0.035, 0.035, 0.62, '#8A5A3C', s * 0.6, -0.55, 2.58, 6)
    k.box(0.16, 0.13, 0.13, '#B9794E', 0.42, -0.045, 2.3)
    k.pole(0.06, 0.06, 0.13, '#3E8EE0', -0.46, -0.045, 2.35, 8)
  })
}

/** Quán nước dừa mái lá. */
function beachBar(k: Kit) {
  k.at(-7.0, 1.4, Math.PI / 2, 1.1, () => {
    k.box(0.7, 0.2, 0.18, '#B9794E', 0, -0.06, 0.16)
    k.box(0.78, 0.03, 0.24, '#FFE3A0', 0, 0.14, 0.16)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.pole(0.02, 0.024, 0.56, '#8A5A3C', sx * 0.36, -0.08, sz * 0.24, 5)
    k.put(new ConeGeometry(0.72, 0.36, 4), '#E3B65B', 0, 0.64, 0, 0, Math.PI / 4)
    k.put(new ConeGeometry(0.46, 0.24, 4), '#F0C96F', 0, 0.8, 0, 0, Math.PI / 4)
    for (let i = 0; i < 3; i++) k.put(new IcosahedronGeometry(0.05, 0), '#5DBB62', -0.2 + i * 0.12, 0.21, 0.16)
    for (const x of [-0.22, 0.04, 0.3]) k.pole(0.06, 0.05, 0.13, '#F0495A', x, -0.1, 0.42, 7)
  })
}

/** Thuyền thúng úp, ván lướt, lâu đài cát, phao, bóng. */
function toys(k: Kit, docked: boolean) {
  for (const [x, z, c] of docked ? [] : ([[-1.2, 7.28, '#C98A58'], [-0.72, 7.42, '#B5653C']] as const)) {
    k.put(new SphereGeometry(0.2, 12, 5, 0, TAU, 0, Math.PI / 2), c, x, -0.16, z)
    k.put(new TorusGeometry(0.2, 0.022, 5, 14), '#8A5A3C', x, -0.15, z, Math.PI / 2)
  }
  ;(['#4FC3E8', '#FFC93C', '#FF6B8B'] as const).forEach((c, i) => {
    const s = new Shape()
    s.absellipse(0, 0, 0.075, 0.33, 0, TAU)
    k.put(new ShapeGeometry(s, 10), c, -6.95 + i * 0.05, 0.2, 2.5 + i * 0.2, 0, Math.PI / 2, 0.12)
  })
  k.at(4.1, 7.25, 0.3, 1, () => {
    k.box(0.34, 0.1, 0.34, '#EBCF94', 0, -0.14, 0)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.pole(0.055, 0.06, 0.17, '#F3DBA3', sx * 0.15, -0.14, sz * 0.15, 7)
      k.put(new ConeGeometry(0.065, 0.09, 7), '#E0BC78', sx * 0.15, 0.075, sz * 0.15)
    }
    k.pole(0.006, 0.006, 0.16, '#8A5A3C', 0, -0.04, 0, 4)
    k.box(0.08, 0.05, 0.008, '#F0495A', 0.04, 0.07, 0)
  })
  k.put(new TorusGeometry(0.11, 0.045, 6, 14), '#FF6B8B', 1.2, -0.12, 7.35, Math.PI / 2)
  k.put(new IcosahedronGeometry(0.08, 1), '#FFC93C', 2.9, -0.06, 7.2)
  // Lửa trại và khúc gỗ.
  k.at(7.15, 2.2, 0, 1, () => {
    for (let i = 0; i < 3; i++) k.put(new BoxGeometry(0.05, 0.05, 0.3), '#8A5A3C', 0, -0.09, 0, 0, (i * Math.PI) / 3)
    k.put(new ConeGeometry(0.08, 0.2, 6), '#FF8A1F', 0, 0.03, 0)
    k.put(new ConeGeometry(0.045, 0.13, 6), '#FFE27A', 0.02, 0.02, 0.03)
    for (const s of [-1, 1]) k.put(new BoxGeometry(0.09, 0.08, 0.36), '#A87B50', s * 0.27, -0.09, 0)
  })
}

function islets(k: Kit) {
  ISLETS.forEach(([x, z, r], i) => {
    k.at(x, z, i, 1, () => {
      k.put(new ConeGeometry(r + 0.5, 0.62, 28), '#FBE7B4', 0, -0.35, 0)
      k.put(new SphereGeometry(r * 0.62, 18, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.32, 1), '#8CCB6C', 0, -0.17, 0)
      palm(k, -0.1, 0.05, 1.25)
      if (i !== 2) palm(k, 0.3, -0.2, 0.95)
      rock(k, r * 0.6, -0.17, r * 0.35, 0.17)
      if (i === 1) {
        // Rương kho báu.
        k.box(0.26, 0.12, 0.17, '#B5653C', 0.3, -0.02, 0.45)
        k.box(0.27, 0.05, 0.18, '#FFC93C', 0.3, 0.09, 0.42, -0.5)
      }
    })
  })
}

/** Phía trước và phải là phía người chơi ngồi: chỉ đặt đồ thấp cho khỏi che chữ trên ô. */
const PALMS = [[-6.75, -5.1, 1.35], [-7.0, -3.6, 1.15], [-6.65, -0.6, 1.25], [-7.05, 3.7, 1.2], [-6.85, 5.0, 1.05], [-4.6, -7.05, 1.3], [-2.3, -6.85, 1.15], [0.4, -7.1, 1.3], [3.3, -6.95, 1.2], [5.6, -6.9, 1.1], [6.95, -5.8, 1.2]] as const
const TREES = [[-6.62, -4.35, 1.1], [-6.7, -2.4, 1.2], [-6.6, 0.3, 0.9], [-6.65, 2.7, 0.9], [-5.6, -6.75, 1.1], [-3.4, -6.75, 1.2], [-1.1, -6.7, 1.1], [1.6, -6.75, 1.2], [2.4, -6.65, 0.9], [4.5, -6.7, 1.1], [6.75, -4.6, 0.9], [6.7, -3.2, 0.7]] as const
const GREENS = ['#3FA35C', '#57B75F', '#2F9468', '#7CC04E']

/** `docked`: tám bè đã cập mép đảo (CN-39), dọn đồ khỏi chỗ bè. */
export function buildIsland(docked = false): BufferGeometry {
  const k = new Kit()
  const free = (x: number, z: number) => !docked || RAFTS.every((r) => Math.hypot(r.x - x, r.z - z) > 1.05)
  land(k)
  for (const [x, z, s] of PALMS) if (free(x, z)) palm(k, x, z, s)
  TREES.forEach(([x, z, s], i) => free(x, z) && tree(k, x, z, s, i === 3 || i === 9 ? '#FF9EBB' : GREENS[i % 4]!))
  lighthouse(k)
  pier(k)
  if (!docked) beachBar(k)
  toys(k, docked)
  lounger(k, 1.9, 7.22, 0.1, '#F0495A')
  lounger(k, 5.2, 7.0, 0.35, '#3E8EE0')
  lounger(k, 7.2, 4.2, 1.4, '#FFB829')
  if (!docked) lounger(k, 7.25, 0.4, 1.7, '#35A56B')
  lounger(k, 7.2, -1.6, 1.5, '#F0495A')
  for (const [x, z, s] of [[7.9, 6.2, 0.2], [8.15, 5.7, 0.13], [-7.9, 6.6, 0.24], [-8.2, -1.4, 0.2], [2.2, -8.2, 0.22], [8.3, -4.4, 0.24], [8.5, -4.0, 0.15], [-0.2, 8.25, 0.12]] as const) rock(k, x, -0.24, z, s)
  // Bụi hoa thấp viền vỉa hè, chỗ nào cũng có mà không che chữ.
  let seed = 23
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 130; i++) {
    const side = Math.floor(random() * 4)
    const t = (random() * 2 - 1) * 6.4
    const out = 6.33 + random() * 0.32
    const [x, z] = ([[t, out], [t, -out], [out, t], [-out, t]] as const)[side]!
    if (!free(x, z)) continue
    if (i % 3) k.put(new IcosahedronGeometry(0.05 + random() * 0.05, 0), GREENS[i % 4]!, x, 0.03, z, random() * 3)
    else k.put(new IcosahedronGeometry(0.035, 0), ['#FF7FA6', '#FFE27A', '#FFFDF6'][i % 9 / 3]!, x, 0.06, z)
  }
  islets(k)
  return k.merge()
}

/** Thuyền buồm nhỏ; mũi hướng +X. */
export function buildSail(sail: string, hull: string): BufferGeometry {
  const k = new Kit()
  k.box(0.72, 0.16, 0.3, hull, 0, -0.05, 0)
  k.put(new ConeGeometry(0.15, 0.3, 4).rotateY(Math.PI / 4), hull, 0.5, 0.03, 0, 0, 0, -Math.PI / 2)
  k.box(0.76, 0.03, 0.33, '#FFF6E6', 0, 0.11, 0)
  k.pole(0.016, 0.02, 1, '#8A5A3C', 0.05, 0.1, 0, 6)
  const tri = (w: number, h: number) => new Shape().moveTo(0, 0).lineTo(w, 0).lineTo(0, h)
  k.put(new ShapeGeometry(tri(-0.42, 0.8)), sail, 0.03, 0.24, 0.02)
  k.put(new ShapeGeometry(tri(0.36, 0.62)), '#FFFDF6', 0.08, 0.26, 0.02)
  return k.merge()
}

/** Thuyền đánh cá mắt tròn. */
export function buildFisher(): BufferGeometry {
  const k = new Kit()
  k.box(0.9, 0.17, 0.36, '#2F8FD0', 0, -0.05, 0)
  k.box(0.94, 0.05, 0.4, '#F0495A', 0, 0.1, 0)
  k.put(new ConeGeometry(0.19, 0.34, 4).rotateY(Math.PI / 4), '#2F8FD0', 0.6, 0.05, 0, 0, 0, -Math.PI / 2)
  for (const s of [-1, 1]) {
    k.put(new SphereGeometry(0.045, 8, 6), '#FFFDF6', 0.45, 0.06, s * 0.17)
    k.put(new SphereGeometry(0.022, 6, 5), '#2B2350', 0.47, 0.06, s * 0.205)
  }
  k.box(0.3, 0.24, 0.26, '#FFF6E6', -0.15, 0.14, 0)
  k.box(0.12, 0.1, 0.27, '#8FD6E8', -0.06, 0.24, 0)
  k.box(0.38, 0.04, 0.33, '#FFC93C', -0.15, 0.38, 0)
  k.pole(0.012, 0.012, 0.4, '#8A5A3C', 0.2, 0.12, 0, 5)
  k.box(0.17, 0.11, 0.008, '#F0495A', 0.28, 0.41, 0)
  return k.merge()
}

/** Thuyền thúng có người chèo đội nón lá. */
export function buildBasket(): BufferGeometry {
  const k = new Kit()
  k.pole(0.24, 0.16, 0.16, '#C98A58', 0, -0.05, 0, 14)
  k.put(new TorusGeometry(0.24, 0.025, 5, 16), '#8A5A3C', 0, 0.11, 0, Math.PI / 2)
  k.pole(0.06, 0.08, 0.2, '#7B5BD6', 0, 0.08, 0, 8)
  k.put(new SphereGeometry(0.06, 8, 6), '#FFD9B8', 0, 0.33, 0)
  k.put(new ConeGeometry(0.15, 0.1, 12), '#F6E3B8', 0, 0.41, 0)
  k.put(new BoxGeometry(0.02, 0.02, 0.6), '#8A5A3C', 0.1, 0.16, 0.18, 0.5)
  return k.merge()
}

/** Cá voi ló lưng. */
export function buildWhale(): BufferGeometry {
  const k = new Kit()
  k.put(new SphereGeometry(0.42, 16, 10).scale(1.45, 0.72, 0.95), '#4C7FD1', 0, 0, 0)
  k.put(new SphereGeometry(0.4, 16, 8).scale(1.4, 0.55, 0.96), '#CFE3FF', 0.04, -0.09, 0)
  for (const s of [-1, 1]) {
    k.put(new SphereGeometry(0.035, 6, 5), '#2B2350', 0.4, 0.07, s * 0.3)
    k.put(new BoxGeometry(0.26, 0.05, 0.16), '#4C7FD1', -0.86, 0.3, s * 0.11, 0, s * 0.5, -0.3)
  }
  k.put(new ConeGeometry(0.13, 0.55, 8), '#4C7FD1', -0.66, 0.14, 0, 0, 0, 1.05)
  for (const a of [-0.5, 0, 0.5]) k.put(new ConeGeometry(0.035, 0.34, 6), '#E9FBFF', 0.1 + a * 0.2, 0.46, 0, 0, 0, Math.PI - a)
  return k.merge()
}

export function buildCloud(): BufferGeometry {
  const k = new Kit()
  for (const [x, y, z, r] of [[0, 0, 0, 0.62], [0.62, -0.08, 0.1, 0.46], [-0.64, -0.06, 0.05, 0.48], [0.2, 0.05, 0.42, 0.42], [-1.1, -0.18, 0, 0.3], [1.1, -0.2, 0.05, 0.3]] as const) k.put(new IcosahedronGeometry(r, 2).scale(1, 0.62, 1), '#FFFFFF', x, y, z)
  return k.merge()
}

/** Hải âu, cánh dang. */
export function buildGull(): BufferGeometry {
  const k = new Kit()
  k.put(new SphereGeometry(0.06, 8, 5).scale(1.9, 0.8, 0.8), '#FFFDF6', 0, 0, 0)
  k.put(new ConeGeometry(0.02, 0.06, 5), '#FF8A1F', 0.13, 0, 0, 0, 0, -Math.PI / 2)
  for (const s of [-1, 1]) {
    k.put(new BoxGeometry(0.1, 0.012, 0.2), '#FFFDF6', 0, 0.04, s * 0.12, s * -0.35)
    k.put(new BoxGeometry(0.07, 0.012, 0.16), '#9AA3C7', -0.02, 0.06, s * 0.28, s * 0.25)
  }
  return k.merge()
}

/** Xe con chạy quanh phố; đầu xe hướng +Z. */
export function buildCar(color: string): BufferGeometry {
  const k = new Kit()
  k.box(0.17, 0.07, 0.32, color, 0, 0.03, 0)
  k.box(0.145, 0.07, 0.17, '#CFF1FF', 0, 0.1, -0.02)
  k.box(0.15, 0.015, 0.17, color, 0, 0.165, -0.02)
  for (const sx of [-1, 1]) for (const z of [-0.1, 0.1]) k.put(new BoxGeometry(0.03, 0.06, 0.06), '#2B2350', sx * 0.08, 0.03, z)
  for (const sx of [-1, 1]) k.box(0.035, 0.025, 0.01, '#FFE27A', sx * 0.05, 0.055, 0.16)
  return k.merge()
}
