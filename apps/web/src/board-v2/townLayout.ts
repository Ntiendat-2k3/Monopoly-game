import { ISLETS, coast, landHeight, rayTo, shore } from './shore'

/*
 * Chỗ đứng của mọi thứ trong phố và ngoài bãi biển (CN-30). Chỉ là số liệu, không dùng three, để kiểm được bằng test.
 * Phố, làng, chợ, hội chợ, hải đăng, cầu tàu ở đúng chỗ của v1.
 */

export type Spot = { x: number; y: number; z: number; turn: number; size: number }
/** `paint`: màu nhuộm lên nước sơn của mẫu. */
export type Put = Spot & { model: string; tilt?: readonly [number, number]; paint?: string }
/** Cây, cỏ vẽ gộp: `tint` lệch màu, âm là xanh hơn, dương là vàng hơn. */
export type Plant = Spot & { tint: number }

export const WHEEL = { x: -2.95, y: 0.8, z: -2.95, turn: Math.PI * 0.19, size: 0.1, reach: 0.6 }
/** Xe chạy vòng quanh phố: mẫu, chỗ xuất phát trên đường. */
export const CARS = [['xe0', 3], ['xe1', 14], ['xe2', 25]] as const
/** Đảo vỡ thì trực thăng thay xe, cùng màu và cùng vòng đường cũ (YC-175): màu sơn, màu sọc, chỗ cất cánh, bay cao bao nhiêu, cỡ. */
export const CHOPPERS = [
  { body: '#C4342A', trim: '#F4F1E8', start: 3, high: 1.35, size: 1.1 },
  { body: '#E8B13A', trim: '#23272E', start: 14, high: 1.75, size: 1.1 },
  { body: '#EDF1F2', trim: '#1E8A83', start: 25, high: 1.5, size: 1.1 },
] as const
/** Thuyền: mẫu, chỗ neo, hướng mũi, cỡ, chìm thêm bao nhiêu, nhịp lắc. */
export const BOATS = [
  { model: 'tauca', x: -1.95, z: 9.35, turn: 2.75, size: 0.115, sink: 0, phase: 0 },
  { model: 'thung', x: 3.4, z: 9.0, turn: 0.4, size: 0.14, sink: 0, phase: 1.7 },
  { model: 'buom0', x: 13.4, z: 4.2, turn: 1.2, size: 0.17, sink: 0, phase: 3.1 },
  { model: 'buom1', x: -13.6, z: 2.2, turn: -0.6, size: 0.18, sink: 0, phase: 4.4 },
  { model: 'tauco_nhe', x: 4.2, z: -16.5, turn: 0.35, size: 3.6, sink: 0.24, phase: 2.2 },
] as const

const { PI, sin, cos, abs, min, max, hypot } = Math
const TAU = PI * 2

/** Dãy số cố định: mọi máy thấy cùng một hòn đảo. */
export function dice(seed: number) {
  let n = seed
  return () => (n = (n * 16807) % 2147483647) / 2147483647
}

export function town() {
  const next = dice(17)
  const still: Put[] = []
  const put = (model: string, x: number, y: number, z: number, turn: number, size: number, tilt?: readonly [number, number]) => still.push({ model, x, y, z, turn, size, tilt })

  // Dãy nhà ống ở góc phố, làng mái ngói, hội chợ, chợ.
  for (const [x, k] of [[1.92, 0], [2.36, 1], [2.8, 2], [3.24, 3], [3.68, 4]] as const) put(`ong${k}`, x, 0, -3.14, 0, 0.098)
  for (const [z, k] of [[-2.36, 1], [-1.92, 2], [-1.48, 0]] as const) put(`ong${k}`, 3.52, 0, z, -PI / 2, 0.096)
  put('ngoi0', -3.2, 0, 2.3, 0.9, 0.098)
  put('ngoi1', -2.2, 0, 3.42, 0.25, 0.095)
  put('chanquay', WHEEL.x, 0, WHEEL.z, WHEEL.turn, WHEEL.size)
  put('rap0', -1.95, 0, -3.45, 0.3, 0.115)
  put('rap1', -3.5, 0, -1.85, 0.3, 0.115)
  put('sap0', 2.2, 0, 3.5, 0, 0.13)
  put('sap1', 2.8, 0, 3.5, 0, 0.13)
  put('sap1', 3.55, 0, 2.95, PI * 1.5, 0.13)
  put('sap0', 3.55, 0, 2.35, -PI / 2, 0.13)
  put('odu0', 2.5, 0, 2.72, 0.4, 0.115)
  put('odu1', 3.02, 0, 2.42, 1.2, 0.115)
  put('odu2', 3.02, 0, 3.02, 2.2, 0.115)
  // Đèn quanh hồ và dọc đường.
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 0.39
    put('den', sin(a) * 2.8, 0, cos(a) * 2.8, a, 0.105)
  }
  for (const side of [-1, 1])
    for (const t of [-2.8, 0.9, 2.8]) {
      put('den', side * 3.96, 0, t, PI / 2, 0.105)
      put('den', t, 0, side * 3.96, 0, 0.105)
    }
  // Trong hồ.
  put('caugo', 0, -0.03, -2.36, PI, 0.105)
  put('sen', 1.15, -0.05, 1.35, 0.4, 0.17)
  put('sen', 1.3, -0.05, -1.15, 2, 0.16)
  put('sen', -1.6, -0.05, 0.9, 3.4, 0.17)
  put('thung', 1.5, -0.07, 0.3, 0.8, 0.1)
  // Bãi biển.
  put('haidang', -7.1, 0.02, -6.95, 0.7, 0.118)
  put('cautau', -3.6, -0.2, 7.05, 0, 0.1)
  put('bar', -7.0, -0.03, 1.4, PI / 2, 0.135)
  for (const [x, z, turn, k] of [[1.9, 7.2, 0.1, 0], [5.2, 6.98, 0.35, 1], [7.2, 4.2, 1.4, 2], [7.25, 0.4, 1.7, 1], [7.2, -1.6, 1.5, 0]] as const)
    put(`odu${k}`, x, landHeight(coast(x, z)) - 0.005, z, turn, 0.135)
  put('phao', 1.25, -0.1, 7.45, 0.4, 0.26, [0.1, 0.1])
  put('thung', -1.25, -0.14, 7.35, 0, 0.12, [PI - 0.2, 0])
  put('thung', -0.65, -0.15, 7.5, 1, 0.115, [PI + 0.1, 0.1])

  // Đá: quanh hải đăng, vài cụm và sỏi dọc bờ. Hòn nhỏ dùng mẫu ít tam giác.
  const rock = (x: number, z: number, size: number, y = landHeight(shore(x, z))) =>
    put(`da${next() < 0.5 ? 0 : 1}${size < 0.5 ? '_nho' : ''}`, x, y - size * 0.16, z, next() * 6, size)
  for (const [x, z, size] of [[-7.5, -6.5, 0.75], [-6.7, -7.45, 0.7], [-7.65, -7.35, 0.85], [-7.0, -7.8, 0.5], [-7.95, -6.9, 0.45], [-6.4, -7.6, 0.4], [7.9, 6.2, 0.6], [8.2, 5.7, 0.4], [7.6, 6.7, 0.35], [-7.9, 6.6, 0.6], [-8.2, 6.1, 0.4], [-8.2, -1.4, 0.55], [-8.35, -0.9, 0.35], [-1.9, -8.35, 0.75], [-1.45, -8.75, 0.45], [6.9, -8.5, 0.8], [7.35, -8.0, 0.5], [6.5, -9.3, 0.4], [8.3, -4.4, 0.6], [8.55, -3.9, 0.45], [8.6, -4.9, 0.3], [-0.2, 8.2, 0.35], [-3.0, -8.15, 0.45], [-8.4, 3.9, 0.35]] as const) rock(x, z, size)
  for (let i = 0; i < 30; i++) {
    const a = next() * TAU
    const r = rayTo(a, -0.25 + next() * 1.3)
    rock(cos(a) * r, sin(a) * r, 0.08 + next() * 0.16)
  }

  const palms: Plant[] = []
  const trees: Plant[] = []
  const grass: Plant[] = []
  const flowers: Plant[] = []
  const bushes: Plant[] = []
  const plant = (list: Plant[], x: number, y: number, z: number, turn: number, size: number, tint: number) => list.push({ x, y, z, turn, size, tint })

  ISLETS.forEach(([x, z, r], i) => {
    plant(palms, x - 0.1, 0.02, z + 0.05, 1 + i, 0.17, 0.1)
    plant(palms, x + 0.3, 0, z - 0.2, 3.4 + i, 0.13, 0)
    rock(x + r * 0.7, z + r * 0.3, 0.5, -0.12)
    rock(x - r * 0.6, z - r * 0.45, 0.4, -0.12)
    rock(x - r * 0.75, z + r * 0.5, 0.25, -0.2)
  })
  const beachPalms = [[-6.75, -5.1, 1.35], [-7.0, -3.6, 1.15], [-6.65, -0.6, 1.25], [-7.05, 3.7, 1.2], [-6.85, 5.0, 1.05], [-4.6, -7.05, 1.3], [-2.3, -6.85, 1.15], [6.2, -7.1, 1.05], [6.95, -5.8, 1.2]] as const
  beachPalms.forEach(([x, z, size], i) => plant(palms, x, -0.02, z, i * 2.1, size * 0.125, next() * 0.3))
  const townPalms = [[-1.85, 3.75, 1], [-3.7, 1.75, 0.9], [-1.5, 2.85, 0.8], [1.85, 2.4, 0.75], [3.7, 3.65, 0.8], [2.75, -1.7, 0.7]] as const
  townPalms.forEach(([x, z, size], i) => plant(palms, x, 0, z, i * 1.7, size * 0.115, next() * 0.3))
  for (const [x, z, size] of [[-6.62, -4.35, 1.1], [-6.7, -2.4, 1.2], [-6.6, 0.3, 0.9], [-6.65, 2.7, 0.9], [-5.6, -6.75, 1.1], [-3.4, -6.75, 1.2], [-1.1, -6.7, 1.1], [6.75, -4.6, 0.9], [6.7, -3.2, 0.7]] as const) plant(trees, x, 0, z, next() * 6, size * (0.72 + next() * 0.12), next() - 0.4)
  for (const [x, z, size] of [[-2.35, -2.1, 1], [-3.72, -3.75, 0.9], [-1.2, -3.6, 0.95], [-0.6, -3.7, 0.8], [0.62, -3.6, 1], [1.2, -3.72, 0.75], [1.35, -2.75, 0.85], [3.72, -0.95, 0.9], [2.95, -1.05, 0.75], [3.6, 0.7, 0.9], [3.72, 1.35, 0.8], [3.05, 1.3, 0.7], [1.2, 3.7, 0.8], [1.6, 3.0, 0.7], [0.6, 3.72, 0.65], [-0.7, 3.7, 0.7], [-1.0, 3.2, 0.8], [-3.72, 0.65, 0.9], [-3.7, -0.65, 0.95], [-3.1, -1.05, 0.75]] as const) plant(trees, x, 0, z, next() * 6, size * (0.55 + next() * 0.1), next() - 0.4)

  for (let i = 0; i < 420; i++) {
    if (i % 3) {
      const a = next() * TAU
      const r = rayTo(a, -1.35 + next() * 0.42)
      // Ở góc bàn bãi cỏ hẹp lại, đừng để cỏ mọc lên ô góc.
      if (max(abs(cos(a) * r), abs(sin(a) * r)) > 6.3) plant(grass, cos(a) * r, -0.01, sin(a) * r, next() * 6, 0.075 + next() * 0.07, next() - 0.3)
      continue
    }
    const x = (next() * 2 - 1) * 3.95
    const z = (next() * 2 - 1) * 3.95
    if (hypot(x, z) > 2.85 && min(abs(x), abs(z)) > 0.3) plant(grass, x, 0, z, next() * 6, 0.05 + next() * 0.05, next() - 0.3)
  }
  // Bụi và hoa viền ngoài hàng ô.
  for (let i = 0; i < 46; i++) {
    const t = (next() * 2 - 1) * 6.3
    const out = 6.42 + next() * 0.25
    const [x, z] = ([[t, out], [t, -out], [out, t], [-out, t]] as const)[i % 4]!
    if (i % 3) plant(bushes, x, -0.01, z, next() * 6, 0.09 + next() * 0.07, next() - 0.4)
    else plant(flowers, x, 0, z, next() * 6, 0.13 + next() * 0.05, 0)
  }
  for (let i = 0; i < 26; i++) {
    const a = next() * TAU
    const r = 2.95 + next() * 0.5
    if (min(abs(cos(a) * r), abs(sin(a) * r)) > 0.4) plant(bushes, cos(a) * r, 0, sin(a) * r, next() * 6, 0.07 + next() * 0.05, next() - 0.4)
  }
  return { still, palms, trees, grass, flowers, bushes }
}
