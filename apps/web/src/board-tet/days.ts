import { BufferAttribute, BufferGeometry, InstancedMesh, Mesh, Points, ShaderMaterial, type Group } from 'three'
import { tetDay, type TetKey } from '@benden/rules'
import { BEND_Z, ROAD_Z, TIP_Z } from '../board/layout'
import { pause } from '../steps'
import { LIVELY, STILL, dealer, detail, quiet, smooth, spread, tet, type Put } from './matter'
import { model } from './models'
import { GATE_Z } from './homes'
import { MATS, TRAY_Z, scrolls } from './yard'
import type { Kit, Layer } from './kit'

const { PI, sin, cos, abs, max, min } = Math

/** Nền sân, và mặt sân hội cao hơn một chút. */
const [STREET, YARD] = [-0.12, -0.1]
/** Chân cây nêu. */
const POLE = [7.35, ROAD_Z[0] - 1.15] as const

const NEW_YEAR: readonly Layer[] = ['lanterns', 'carpet', 'flowers', 'scholar', 'feast', 'crowd', 'ring', 'drums', 'border']
const FAIR: readonly Layer[] = [...NEW_YEAR, 'pots', 'swing', 'puppets', 'banners']
/** Mỗi ngày Tết bật những lớp nào (YC-209). */
const LAYERS: Record<TetKey, readonly Layer[]> = {
  chap25: ['graves', 'sweep', 'pole'],
  chap28: ['pole', 'lanterns', 'carpet', 'flowers', 'market', 'wrap', 'ladders', 'scholar', 'border'],
  'giao-thua': ['pole', 'lanterns', 'carpet', 'flowers', 'cauldron', 'supper', 'altar', 'crackers', 'border'],
  mung1: ['pole', ...NEW_YEAR, 'crackers', 'children'],
  mung2: ['pole', ...NEW_YEAR, 'children', 'swing', 'guests'],
  mung3: ['pole', ...NEW_YEAR, 'children', 'swing', 'guests', 'graves'],
  mung7: FAIR,
  'hoi-xuan': FAIR,
  ram: ['lanterns', 'carpet', 'flowers', 'crowd', 'drums', 'swing', 'puppets', 'banners', 'floats', 'palanquin', 'feast', 'scholar'],
}
export const layersOf = (round: number): ReadonlySet<Layer> => new Set(LAYERS[tetDay(round).key])

/** Mùng Bảy hạ nêu: cây nêu ngả dần xuống quanh gốc, `k` là 0 thì đứng, 1 thì nằm. */
export function lower(group: Group, k: number) {
  const a = k * 1.12
  const [c, s] = [cos(a), sin(a)]
  group.rotation.z = a
  group.position.set(POLE[0] - (POLE[0] * c - STREET * s), STREET - (POLE[0] * s + STREET * c), 0)
}

/** Từng vật trong lớp hiện ra lần lượt từ phía đình xuống, `k` từ 0 tới 1. */
export function appear(group: Group, k: number) {
  group.visible = k > 0.002
  if (!group.visible) return
  for (const child of group.children) {
    if (child.userData.free) continue
    if (!(child instanceof InstancedMesh)) {
      // Đình là một khối to: dâng từ đất lên.
      if (child.userData.rises) child.scale.setY(child.scale.x * Math.max(0.001, smooth(0, 1, k * 1.3 - 0.3)))
      else child.visible = k > 0.4
      continue
    }
    const now = child.instanceMatrix.array
    const full = (child.userData.full ??= now.slice()) as Float32Array
    for (let i = 0; i < child.count; i++) {
      const j = i * 16
      const [x, z] = [full[j + 12]!, full[j + 14]!]
      const late = min(1, max(0, (z + 14) / 27)) * 0.8 + 0.2 * abs(sin(x * 7.3 + z * 3.1))
      const t = min(1, max(0, k * 1.9 - late * 0.9))
      const size = max(0.0001, smooth(0, 1, t) + 0.16 * sin(PI * t) * t)
      for (let q = 0; q < 11; q++) now[j + q] = full[j + q]! * size
    }
    child.instanceMatrix.needsUpdate = true
  }
}

type Plume = readonly [x: number, y: number, z: number, rise: number, size: number]
/** Khói hương, khói bếp. */
export function smoke(list: readonly Plume[], puffs = 9, tint = [0.86, 0.84, 0.82], strength = 0.2): Points {
  const shape = new BufferGeometry()
  const all = list.flatMap((p, i) => Array.from({ length: puffs }, (_, j) => ({ p, at: j / puffs + i * 0.137 })))
  shape.setAttribute('position', new BufferAttribute(Float32Array.from(all.flatMap(({ p }) => p.slice(0, 3))), 3))
  shape.setAttribute('aK', new BufferAttribute(Float32Array.from(all.flatMap(({ p, at }) => [at, p[3], p[4]])), 3))
  const points = quiet(
    new Points(
      shape,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: tet,
        vertexShader: /* glsl */ `
          attribute vec3 aK;
          uniform float uTime, uPixels;
          varying float vFade;
          void main() {
            float t = fract(aK.x + uTime * 0.16);
            vec4 v = modelViewMatrix * vec4(position + vec3(0.16 * sin(uTime * 0.7 + aK.x * 20.0) * t + 0.22 * t * t, t * aK.y, 0.10 * cos(uTime * 0.6 + aK.x * 30.0) * t), 1.0);
            gl_Position = projectionMatrix * v;
            gl_PointSize = min(300.0, aK.z * (0.35 + 1.5 * t) * uPixels * (projectionMatrix[3][3] > 0.5 ? 1.0 : 1.0 / -v.z));
            vFade = smoothstep(0.0, 0.12, t) * (1.0 - t) * (1.0 - t);
          }`,
        fragmentShader: /* glsl */ `
          varying float vFade;
          uniform float uNight;
          void main() {
            float r = length(gl_PointCoord - 0.5) * 2.0;
            gl_FragColor = vec4(vec3(${tint.map((v) => v.toFixed(2)).join(', ')}) * mix(1.0, 0.5, uNight), vFade * ${strength.toFixed(2)} * pow(max(0.0, 1.0 - r), 1.3));
            #include <colorspace_fragment>
          }`,
      }),
    ),
  )
  points.frustumCulled = false
  points.renderOrder = 4
  points.userData.free = true
  return points
}


/** Vật và người của từng ngày. Trả về phần tự chuyển động. */
export async function days(kit: Kit): Promise<(t: number) => void> {
  const random = dealer(23)
  const between = (a: number, b: number) => a + (b - a) * random()
  const puts = new Map<Layer, Map<string, Put[]>>()
  let layer: Layer = 'always'
  const at = (name: Layer) => void (layer = name)
  const add = (name: string, ...p: Put) => {
    const own = puts.get(layer) ?? new Map<string, Put[]>()
    puts.set(layer, own)
    own.set(name, [...(own.get(name) ?? []), p])
    if (/^(dao|mai|quat|chau|da$)/.test(name)) kit.shade(layer, p[0], p[2], (p[4] as number) * (name === 'da' ? 4 : 1.7), 0.85)
  }
  const pot = () => `chau${Math.floor(random() * 4)}`
  const person = (x: number, z: number, turn: number, size = 0.35, name?: string) => {
    add(name ?? `ng${Math.floor(random() * 8)}`, x, STREET, z, turn + between(-0.2, 0.2), size * between(0.94, 1.06))
    kit.shade(layer, x, z, 0.24, 0.9)
  }
  /** Ngồi trên sân. */
  const sit = (name: string, x: number, z: number, turn: number, size: number) => {
    add(name, x, YARD, z, turn, size)
    kit.shade(layer, x, z, 0.3, 0.9)
  }
  const facing = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z)

  // Quanh năm: cây đa, ít người qua lại.
  for (const [x, z, size] of [[-10.5, -20.5, 0.52], [10.8, -21, 0.5], [-7, -28, 0.6], [2.5, -29.5, 0.62], [9.5, -28.5, 0.62], [-17, -25, 0.6], [18, -25, 0.6], [-26, -22, 0.7], [27, -23, 0.7]] as const) add('da', x, STREET, z, x, size)
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) person(side * between(7.75, 8.6), between(-8.5, 10), random() * 6)

  // Tảo mộ ngoài đồng, quét sân đình, dựng nêu.
  at('graves')
  const incense: Plume[] = []
  const graves = [[-3.5, 18, 0.12], [-1.2, 17.7, 0.04], [1.1, 17.8, -0.03], [3.4, 18.1, -0.12], [-2.4, 20.2, 0.08], [0, 20, 0], [2.4, 20.3, -0.07]] as const
  graves.forEach(([x, z, turn], i) => {
    add(`mo${i % 2}`, x, -0.2, z, turn, 0.46)
    incense.push([x, 0.2, z + 0.52, 2.1, 0.42])
    if (i % 3 === 1) return
    person(x + 0.55, z + 1.2, PI + 0.35, 0.42)
    person(x - 0.4, z + 1.3, PI - 0.2, i % 2 ? 0.42 : 0.31)
  })
  add('choi', 1.25, -0.2, 19.3, 1, 0.42)
  person(1.1, 19.1, 1.2, 0.42)
  add('da', -7.6, -0.2, 19.2, 1, 0.3)
  add('da', 7.8, -0.2, 18, 2, 0.28)
  kit.layer('graves').add(smoke(incense, 12, [0.97, 0.95, 0.92], 0.62))
  at('sweep')
  for (const [x, z, turn] of [[-1.5, -7.6, 0.6], [2.1, 1.6, -2.2], [-2.9, 2.4, 1.8], [1.2, -5.9, 2.8]] as const) {
    person(x, z, turn)
    add('choi', x + 0.17 * sin(turn), YARD, z + 0.17 * cos(turn), turn, 0.35)
  }
  add('doden', 2.75, YARD, 2.5, 0.5, 0.36)
  add('doden', -2.7, YARD, 0.9, -0.4, 0.34)
  add('doden', 0.4, YARD, -8.6, 0.1, 0.34)
  at('pole')
  add('neu', POLE[0], STREET, POLE[1], 0.3, 0.4)

  // 28 tháng Chạp: hoa về phố, chợ hoa, gói bánh, thang treo đèn.
  at('flowers')
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) add(['dao0', 'quat', 'mai', 'dao1', 'quat', 'mai'][i]!, side * 1.5, YARD, -9.45 + i * 0.72, i * 1.7, i % 3 === 1 ? 0.17 : 0.19)
    for (let j = 0; j < 11; j++) {
      const [x, z] = [side * 8.72, -7.9 + j * 1.5]
      if (j % 4 === 0) {
        add(`sap${j % 8 ? 1 : 0}`, x, STREET, z, (-side * PI) / 2, 0.27)
        add('banh', x - side * 0.5, STREET, z + 0.6, 0, 0.22)
      } else if (j % 4 === 2) {
        add('quat', x, STREET, z, random() * 6, 0.27)
        add('quat', x + side * 0.1, STREET, z + 0.62, random() * 6, 0.24)
        add('dua', x - side * 0.5, STREET, z - 0.3, 0, 0.22)
      } else {
        add(j % 4 === 1 ? 'dao0' : 'mai', x, STREET, z, random() * 6, 0.27)
        add('dao1', x + side * 0.15, STREET, z + 0.7, random() * 6, 0.24)
      }
      for (let q = 0; q < 2; q++) add(pot(), x - side * 0.52, STREET, z + 0.3 * q - 0.7, 0, 0.27)
    }
    add('quat', side * 4.7, STREET, GATE_Z - 0.1, side, 0.42)
    for (let i = 0; i < 9; i++) person(side * between(7.65, 8.15), between(-8.5, 10), random() * 6)
  }
  for (let i = 0; i < 19; i++) {
    const [a, r] = [PI * (0.1 + (0.8 * i) / 18), 7.7 + 0.5 * (i % 2)]
    add(['dao0', 'quat', 'mai', 'dao1'][i % 4]!, r * cos(a), STREET, BEND_Z + r * sin(a), random() * 6, 0.25)
  }
  for (let i = 0; i < 9; i++) {
    const a = PI * between(0.12, 0.88)
    person(7.3 * cos(a), BEND_Z + 7.3 * sin(a), random() * 6)
  }
  const torch = (x: number, z: number, size: number, y: number, glow: number, radius: number, power: number) => {
    add('truden', x, YARD, z, 0, size)
    kit.glow('flowers', x, y, z, glow, 1)
    kit.pool('flowers', x, z, radius, power)
    kit.shade('flowers', x, z, 0.3)
  }
  for (const degree of [20, 55, 125, 160, 200, 235, 305, 340]) torch(3.42 * cos((degree * PI) / 180), TRAY_Z + 3.42 * sin((degree * PI) / 180), 0.36, 0.52, 1.5, 2.4, 0.8)
  for (const side of [-1, 1]) {
    for (const z of [1.1, 2.6, 4.2]) torch(side * 1.2, z, 0.32, 0.45, 1.3, 2, 0.7)
    for (const z of [-9, -7.2]) kit.pool('flowers', side * 2.3, z, 2.3, 0.95)
  }
  at('border')
  for (const side of [-1, 1]) for (let j = 0; j < 15; j++) add(pot(), side * 6.55, STREET, TIP_Z + 0.5 + j, 0, 0.21)
  for (let i = 0; i < 19; i++) {
    const a = PI * (0.1 + (0.8 * i) / 18) + 0.05
    add(pot(), 6.7 * cos(a), STREET, BEND_Z + 6.7 * sin(a), 0, 0.22)
  }
  at('market')
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) add('kehoa', side * 3.05, YARD, -8.75 + i * 1.75, (-side * PI) / 2, 0.32)
    for (const [z, turn] of [[-9.1, 1], [-8.3, 2.2], [-7.5, 1.4], [-6.5, 0.9]] as const) person(side * 2.25, z, side * turn, 0.34)
  }
  at('ladders')
  for (const [x, z, turn] of [[-6.95, -6.9, 0.3], [6.95, -3.4, -0.2], [-6.95, 0.2, 0.2], [6.95, 3.4, -0.3], [2.35, -9.75, 0.2]] as const) {
    add('thang', x, STREET, z, turn, 0.4)
    person(x + (x > 0 ? -0.35 : 0.35), z + 0.35, x > 0 ? 0.9 : -0.9)
  }
  await pause()

  // Chiếu trái: gói bánh, đêm 30 canh nồi bánh chưng, sang năm mới bày cỗ.
  const [lx, lz] = MATS.left
  const around = (name: Layer, x: number, z: number, list: readonly (readonly [name: string, dx: number, dz: number, size: number])[], tx = 0, tz = 0) => {
    at(name)
    for (const [who, dx, dz, size] of list) sit(who, x + dx, z + dz, facing(dx, dz, tx, tz), size)
  }
  at('wrap')
  add('goibanh', lx + 0.05, YARD, lz + 0.1, 0, 0.42)
  add('banh', lx - 0.78, YARD, lz + 0.72, 0.3, 0.26)
  sit('ngoi1', lx + 0.72, lz - 0.1, -PI / 2, 0.35)
  sit('ngoi2', lx + 0.1, lz - 0.62, 0, 0.35)
  sit('ngoi1', lx - 0.7, lz - 0.35, 0.9, 0.34)
  sit('ngoi3', lx + 0.5, lz + 0.72, -2.4, 0.27)
  at('cauldron')
  add('noi', lx - 0.1, YARD, lz - 0.15, 0.4, 0.42)
  add('banh', lx + 0.8, YARD, lz - 0.72, 0.3, 0.24)
  around('cauldron', lx, lz, [['ngoi2', -0.85, 0.45, 0.35], ['ngoi1', 0.75, 0.45, 0.35], ['ngoi3', 0.15, 0.85, 0.28], ['ngoi1', -0.35, 0.88, 0.33]], -0.1, -0.15)
  kit.layer('cauldron').add(smoke([[lx - 0.1, 0.5, lz - 0.15, 1.6, 0.5]], 12, [0.9, 0.88, 0.86], 0.3))
  kit.glow('cauldron', lx - 0.1, 0.12, lz, 3)
  kit.pool('cauldron', lx - 0.1, lz, 2.2, 1.1)
  at('feast')
  add('mamco', lx, YARD, lz, 0, 0.44)
  around('feast', lx, lz, [['ngoi2', 0, -0.72, 0.35], ['ngoi1', 0.72, -0.1, 0.35], ['ngoi1', -0.72, 0, 0.35], ['ngoi3', 0.4, 0.68, 0.28], ['ngoi2', -0.4, 0.7, 0.34]])
  kit.pool('feast', lx, lz, 1.9, 0.8)

  // Chiếu phải: ông đồ cho chữ, đêm 30 là mâm cơm tất niên.
  const [rx, rz] = MATS.right
  at('scholar')
  add('giachu', rx, YARD, rz - 1, 0, 0.32)
  add('bando', rx, YARD, rz + 0.05, 0, 0.36)
  sit('ngoi0', rx, rz - 0.42, 0, 0.36)
  sit('ngoi1', rx - 0.75, rz + 0.15, 1.3, 0.33)
  person(rx + 0.72, rz + 0.2, -1.4, 0.36, 'ng3')
  kit.pool('scholar', rx, rz, 2, 0.75)
  kit.layer('scholar').add(...scrolls())
  at('supper')
  add('mamco', rx, YARD, rz, 0.5, 0.44)
  around('supper', rx, rz, [['ngoi1', 0, -0.72, 0.35], ['ngoi2', 0.72, -0.1, 0.35], ['ngoi0', -0.72, 0, 0.35], ['ngoi3', 0.4, 0.68, 0.28], ['ngoi1', -0.4, 0.7, 0.34]])
  kit.pool('supper', rx, rz, 1.9, 0.8)

  // 30 Tết: mâm cúng ngoài trời, cả làng đứng ngoảnh về đình chờ pháo hoa.
  at('altar')
  const sticks: Plume[] = []
  for (const side of [-1, 1])
    for (const z of [-8.9, -7.2]) {
      add('nguqua', side * 2.5, YARD, z, side, 0.36)
      sticks.push([side * 2.5, 0.45, z, 1.1, 0.16])
      kit.pool('altar', side * 2.5, z, 1.4, 0.5)
      for (const dx of [-0.35, 0.3]) person(side * 2.5 + dx, z + 0.7, PI, dx > 0 ? 0.35 : 0.29)
    }
  kit.layer('altar').add(smoke(sticks, 8))
  for (let i = 0; i < 18; i++) {
    const x = -3.7 + (i * 7.4) / 17
    if (abs(x) > 1) person(x, 0.35 + 0.3 * (i % 2), PI, i % 4 ? 0.35 : 0.27)
  }
  for (let i = 0; i < 10; i++) person((i % 2 ? 1 : -1) * between(1.2, 3.4), between(3, 3.6), PI)
  at('crackers')
  for (const side of [-1, 1]) add('phao', side * 3.6, STREET, GATE_Z + 0.3, -side * 0.5, 0.36)

  // Từ mùng Một: người xem lân, đội trống, trẻ con quây quanh chờ lì xì, họ hàng đi chúc Tết.
  at('drums')
  add('trong', -6.1, STREET, GATE_Z + 0.15, 0.35, 0.44)
  add('trong', 6.1, STREET, GATE_Z + 0.15, -0.35, 0.4)
  for (const [x, dz, turn] of [[-6.1, -0.75, 0.2], [-5.2, -0.3, 0.6], [6.1, -0.75, -0.2], [5.25, -0.3, -0.5]] as const) add('ngtrong', x, STREET, GATE_Z + dz, turn, 0.365)
  at('crowd')
  for (let i = 0; i < 15; i++) {
    const x = -3.75 + i * 0.53
    if (abs(x) > 1.7 && abs(x) < 3.2) person(x + between(-0.1, 0.1), ROAD_Z[1] + 0.42 + between(-0.08, 0.2), PI)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) person(side * (7.8 + i * 0.55), ROAD_Z[1] + 0.5 + between(-0.08, 0.2), PI)
    for (let i = 0; i < 5; i++) person(side * (1.5 + i * 0.42), ROAD_Z[0] - 0.42 - between(0, 0.12), 0)
    for (let i = 0; i < 8; i++) person(side * (10.9 + i * 0.55), ROAD_Z[0] - 0.45 + between(-0.12, 0.05), 0)
  }
  at('ring')
  for (const degree of [-12, -4, 4, 12, 28, 36, 44, 136, 144, 152, 168, 176, 184, 192, 208, 216, 224, 316, 324, 332]) {
    const [a, r] = [(degree * PI) / 180, 3.46 + 0.1 * Number(degree % 3 === 0)]
    person(r * cos(a), TRAY_Z + r * sin(a), Math.atan2(-cos(a), -sin(a)), 0.34)
  }
  at('children')
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * PI
    person(-2.45 + 0.75 * cos(a), -7.7 + 0.95 * sin(a), Math.atan2(-cos(a), -sin(a)), 0.27)
  }
  person(-2.45, -7.7, 0.4, 0.37, 'ng2')
  at('guests')
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = -8.6 + i * 2.5 + (side > 0 ? 0.8 : 0)
      if (z > 4.4) continue
      const turn = i % 2 ? 0 : PI
      person(side * 3.86, z, turn)
      person(side * 3.86, z + 0.34, turn)
      person(side * 3.72, z + 0.62, turn, 0.26)
    }

  // Hội xuân: đu tiên, đập niêu, cờ hội.
  at('swing')
  add('dukhung', 2.5, YARD, -7.6, 0, 0.38)
  for (const [x, z] of [[1.75, -6.5], [2.4, -6.35], [3.1, -6.4], [1.8, -9], [3.2, -9]] as const) person(x, z, facing(x, z, 2.5, -7.6), 0.34)
  at('pots')
  add('gianieu', -2.5, YARD, -7.65, PI / 2, 0.42)
  for (const [x, z] of [[-3.45, -9], [-3.45, -8.2], [-3.45, -7.2], [-3.45, -6.4], [-1.85, -9.3], [-1.85, -6.1]] as const) person(x, z, facing(x, z, -2.5, -7.65), 0.34)
  at('banners')
  for (const side of [-1, 1]) {
    const turn = side > 0 ? 0.15 : PI - 0.15
    for (let i = 0; i < 5; i++) add('cohoi', side * 1.12, YARD, -9.5 + i * 0.95, turn, 0.36)
    for (const z of [1.7, 3.4]) add('cohoi', side * 1.2, YARD, z, turn, 0.34)
    for (let i = 0; i < 3; i++) add('cohoi', side * (2.2 + i * 1.4), STREET, ROAD_Z[0] - 0.75, 0.2, 0.42)
  }

  for (const [name, own] of puts) {
    await pause()
    for (const [what, list] of own) {
      const lively = /^ng(\d|trong)/.test(what) && !['graves', 'altar', 'supper'].includes(name)
      kit.layer(name).add(...spread(what, list, lively ? LIVELY : STILL, !/^(cohoi|hoadang)/.test(what)))
    }
  }

  const seat = quiet(new Mesh(model('dughe', detail.light), STILL))
  seat.scale.setScalar(0.38)
  seat.position.set(2.5, YARD + 5.2 * 0.38, -7.6)
  kit.layer('swing').add(seat)
  const pots = [0, 1, 2, 3, 4, 5].map((i) => {
    const mesh = quiet(new Mesh(model('nieu', detail.light), STILL))
    mesh.scale.setScalar(0.42)
    mesh.rotation.y = PI / 2
    mesh.position.set(-2.5, YARD + 2.96 * 0.42, -7.65 + (i - 2.5) * 0.42)
    return mesh
  })
  kit.layer('pots').add(...pots)
  return (t) => {
    seat.rotation.x = 0.62 * sin(t * 1.55)
    pots.forEach((mesh, i) => (mesh.rotation.x = 0.06 * sin(t * 1.7 + i)))
  }
}
