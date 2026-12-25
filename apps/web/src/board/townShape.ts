import {
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Matrix4,
  Path,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TetrahedronGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type ColorRepresentation,
} from 'three'
import { GATE, ROAD, ROAD_WIDTH } from './ride'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/*
 * Thị trấn quanh hồ giữa bàn (YC-83), chuyển nguyên số đo từ mẫu dựng đã duyệt. Mọi thứ gộp vào một lưới, màu nằm ở đỉnh:
 * cả thị trấn là một lệnh vẽ.
 */

/** Bán kính hồ. */
export const LAKE = 2.3
/** Nửa cạnh phần trống giữa bàn, chừa một khe nhỏ với các ô. */
const LAWN = 4.47
const TAU = Math.PI * 2
const GREENS = ['#3FA35C', '#57B75F', '#2F9468', '#7CC04E']

/** Thợ dựng: đặt từng khối theo hệ trục đang mở, rồi gộp lại. */
export class Kit {
  private parts: BufferGeometry[] = []
  private frame = new Matrix4()

  /** Dựng `build` trong hệ trục dời tới (x, z), xoay `turn`, phóng `size`. */
  at(x: number, z: number, turn: number, size: number, build: () => void) {
    const outer = this.frame
    this.frame = outer.clone().multiply(new Matrix4().compose(new Vector3(x, 0, z), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(size, size, size)))
    build()
    this.frame = outer
  }

  put(shape: BufferGeometry, color: ColorRepresentation, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    g.computeVertexNormals()
    const place = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(1, 1, 1))
    g.applyMatrix4(this.frame.clone().multiply(place))
    const tint = new Color(color)
    const colors = new Float32Array(g.attributes.position!.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new BufferAttribute(colors, 3))
    this.parts.push(g)
  }

  /** Hộp đứng trên cao độ `y`. */
  box(w: number, h: number, d: number, color: ColorRepresentation, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    this.put(new BoxGeometry(w, h, d), color, x, y + h / 2, z, rx, ry, rz)
  }

  pole(top: number, bottom: number, h: number, color: ColorRepresentation, x: number, y: number, z: number, sides = 8) {
    this.put(new CylinderGeometry(top, bottom, h, sides), color, x, y + h / 2, z)
  }

  /** Mái dốc hai bên. */
  roof(w: number, h: number, d: number, color: ColorRepresentation, x: number, y: number, z: number) {
    const s = new Shape()
    s.moveTo(-w / 2, 0)
    s.lineTo(w / 2, 0)
    s.lineTo(0, h)
    this.put(new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), color, x, y, z - d / 2)
  }

  flat(shape: Shape, color: ColorRepresentation, y: number) {
    this.put(new ShapeGeometry(shape, 48), color, 0, y, 0, -Math.PI / 2)
  }

  merge(): BufferGeometry {
    const merged = mergeGeometries(this.parts)
    this.parts.forEach((g) => g.dispose())
    return merged
  }
}

/** Bãi cỏ khoét lỗ cho hồ, đường vòng hồ và bốn lối ra cạnh bàn. */
function ground(k: Kit) {
  const lawn = new Shape()
  lawn.moveTo(-LAWN, -LAWN)
  lawn.lineTo(LAWN, -LAWN)
  lawn.lineTo(LAWN, LAWN)
  lawn.lineTo(-LAWN, LAWN)
  const hole = new Path()
  hole.absarc(0, 0, LAKE, 0, TAU)
  lawn.holes.push(hole)
  k.flat(lawn, '#93CF74', 0)
  k.put(new RingGeometry(LAKE + 0.08, LAKE + 0.42, 64), '#F6E3B8', 0, 0.006, 0, -Math.PI / 2)
  for (const a of [0, 1, 2, 3]) {
    k.at(0, 0, (a * Math.PI) / 2, 1, () => k.put(new PlaneGeometry(0.42, LAWN - LAKE - 0.38), '#F6E3B8', 0, 0.005, (LAWN + LAKE + 0.38) / 2, -Math.PI / 2))
  }
}

/** Đường nhựa sát mép trong các ô, rẽ vào cổng tù ở ô 10 (YC-91). */
function road(k: Kit) {
  const strip = (length: number, width: number, color: string, x: number, y: number, z: number) => k.put(new PlaneGeometry(width, length), color, x, y, z, -Math.PI / 2)
  for (const side of [0, 1, 2, 3]) {
    k.at(0, 0, (side * Math.PI) / 2, 1, () => {
      strip(2 * ROAD + ROAD_WIDTH, ROAD_WIDTH, '#6F6A8E', ROAD, 0.01, 0)
      for (let i = -7; i <= 7; i++) strip(0.26, 0.035, '#FFF6E6', ROAD, 0.014, i * 0.54)
    })
  }
  // Nhánh vào tù nằm đè lên góc ô 10, cao hơn mặt ô một chút.
  k.at(-ROAD, ROAD, -Math.PI / 4, 1, () => {
    k.box(ROAD_WIDTH, 0.05, GATE, '#6F6A8E', 0, 0.002, GATE / 2 + 0.06)
    for (const s of [-1, 1]) {
      k.pole(0.03, 0.035, 0.34, '#FFF6E6', s * 0.25, 0.04, GATE * 0.62)
      k.put(new IcosahedronGeometry(0.05, 0), '#FF3B4E', s * 0.25, 0.4, GATE * 0.62)
    }
  })
}

/** Nền tạm khi thị trấn chưa dựng xong hoặc lỗi: cỏ, đường, chưa có gì trên đó. */
export function plainGround(): BufferGeometry {
  const k = new Kit()
  ground(k)
  return k.merge()
}

export function tree(k: Kit, x: number, z: number, size: number, color: string) {
  k.at(x, z, x * 7, size * 1.12, () => {
    k.pole(0.035, 0.05, 0.2, '#8A5A3C', 0, 0, 0, 6)
    k.put(new IcosahedronGeometry(0.2, 1), color, 0, 0.34, 0)
    k.put(new IcosahedronGeometry(0.14, 0), new Color(color).offsetHSL(0, 0, 0.06), 0.07, 0.47, 0.04)
  })
}

export function palm(k: Kit, x: number, z: number, size: number) {
  k.at(x, z, x * 5, size, () => {
    for (let i = 0; i < 4; i++) k.pole(0.028, 0.034, 0.17, '#A87B50', i * i * 0.012, i * 0.155, 0, 6)
    for (let i = 0; i < 7; i++) {
      k.at(0.12, 0, (i / 7) * TAU, 1, () => {
        k.put(new BoxGeometry(0.085, 0.016, 0.24), '#2F9D5D', 0, 0.66, 0.11, -0.22)
        k.put(new BoxGeometry(0.06, 0.014, 0.2), '#48B56C', 0, 0.63, 0.3, 0.55)
      })
    }
    k.pole(0.04, 0.04, 0.05, '#8A5A3C', 0.12, 0.6, 0.04, 6)
  })
}

type TopKind = 'gable' | 'box' | 'tank'
/** Nhà ống mặt phố, `top` là kiểu mái. */
function townhouse(k: Kit, x: number, z: number, turn: number, h: number, wall: string, trim: string, top: TopKind) {
  const w = 0.33
  k.at(x, z, turn, 1.2, () => {
    k.box(w, h, 0.4, wall, 0, 0, 0)
    k.box(w * 0.8, 0.17, 0.02, '#5A4B86', 0, 0.02, 0.2)
    k.box(w + 0.03, 0.035, 0.14, trim, 0, 0.2, 0.25)
    for (let y = 0.32; y < h - 0.1; y += 0.21) {
      k.box(0.09, 0.11, 0.02, '#CFF1FF', -0.075, y, 0.2)
      k.box(0.09, 0.11, 0.02, '#CFF1FF', 0.075, y, 0.2)
      k.box(w * 0.86, 0.03, 0.07, '#FFF6E6', 0, y - 0.045, 0.225)
    }
    if (top === 'gable') k.roof(w + 0.05, 0.15, 0.44, trim, 0, h, 0)
    else if (top === 'box') {
      k.box(w + 0.03, 0.05, 0.43, trim, 0, h, 0)
      k.box(0.13, 0.1, 0.13, '#EFE8F7', -0.06, h + 0.05, -0.05)
    } else {
      k.box(w + 0.03, 0.04, 0.43, trim, 0, h, 0)
      k.pole(0.07, 0.07, 0.12, '#5CB7E8', 0.05, h + 0.04, -0.05, 8)
    }
  })
}

function street(k: Kit) {
  const row: [number, number, string, string, TopKind][] = [
    [1.92, 0.56, '#FFD27A', '#E2574C', 'gable'],
    [2.33, 0.7, '#8FD6E8', '#2F7FA8', 'box'],
    [2.74, 0.6, '#FF9DB0', '#C9476B', 'gable'],
    [3.15, 0.72, '#FFF0CC', '#E08A3A', 'tank'],
    [3.56, 0.64, '#A9DDB0', '#3C8F63', 'gable'],
  ]
  for (const [x, h, wall, trim, top] of row) townhouse(k, x, -3.08, 0, h, wall, trim, top)
  const side: [number, number, string, string, TopKind][] = [
    [-2.41, 0.58, '#C9B6F2', '#6F5BB8', 'box'],
    [-2.0, 0.7, '#FFB98A', '#C9573E', 'gable'],
    [-1.59, 0.52, '#BFE7F5', '#3B86B0', 'tank'],
  ]
  for (const [z, h, wall, trim, top] of side) townhouse(k, 3.55, z, -Math.PI / 2, h, wall, trim, top)
  const pavement = new Shape()
  pavement.moveTo(1.7, 2.86)
  for (const [x, y] of [[3.32, 2.86], [3.32, 1.34], [3.02, 1.34], [3.02, 2.56], [1.7, 2.56]] as const) pavement.lineTo(x, y)
  k.flat(pavement, '#F0DDB8', 0.007)
}

/** Vòng quay: chỗ đứng, hướng, tâm trục, bán kính. */
export const WHEEL = { x: -2.95, z: -2.95, turn: Math.PI * 0.19, hub: 0.82, r: 0.6 }

/** Phần quay được của vòng quay, tâm ở trục; tám cabin vẽ riêng để luôn đứng thẳng. */
export function buildWheel(): BufferGeometry {
  const k = new Kit()
  for (const z of [-0.07, 0.07]) {
    k.put(new TorusGeometry(WHEEL.r, 0.022, 4, 22), '#FF6B8B', 0, 0, z)
    for (let i = 0; i < 4; i++) k.put(new BoxGeometry(WHEEL.r * 2, 0.018, 0.018), '#FFF6E6', 0, 0, z, 0, 0, (i * Math.PI) / 4)
  }
  k.put(new CylinderGeometry(0.07, 0.07, 0.32, 10), '#FFC93C', 0, 0, 0, Math.PI / 2)
  return k.merge()
}

/** Hội chợ: chân vòng quay và hai rạp. */
function fair(k: Kit) {
  k.at(WHEEL.x, WHEEL.z, WHEEL.turn, 1, () => {
    for (const z of [-0.07, 0.07]) {
      for (const s of [-1, 1]) k.put(new BoxGeometry(0.04, 0.92, 0.03), '#5B6FD6', s * 0.2, WHEEL.hub / 2, z * 1.9, 0, 0, s * 0.46)
    }
    k.box(0.9, 0.06, 0.5, '#E7DDF3', 0, 0, 0)
  })
  const tent = (x: number, z: number, size: number, stripe: string, wall: string) =>
    k.at(x, z, 0.3, size, () => {
      k.pole(0.26, 0.28, 0.2, wall, 0, 0, 0, 10)
      for (let i = 0; i < 10; i++) k.put(new ConeGeometry(0.36, 0.26, 1, 1, false, (i * Math.PI) / 5, Math.PI / 5), i % 2 ? stripe : '#FFF6E6', 0, 0.33, 0)
      k.pole(0.01, 0.01, 0.14, '#5A4B86', 0, 0.44, 0, 5)
      k.box(0.09, 0.05, 0.01, '#FFC93C', 0.05, 0.52, 0)
    })
  tent(-2.05, -3.5, 1, '#E8476A', '#FFE3EA')
  tent(-3.55, -1.98, 0.85, '#3E8EE0', '#DCEFFF')
}

/** Làng quê: nhà ngói, ruộng, đống rơm, con trâu. */
function village(k: Kit) {
  const cottage = (x: number, z: number, turn: number, size: number, tiles: string) =>
    k.at(x, z, turn, size, () => {
      k.box(0.62, 0.24, 0.4, '#FFF1D0', 0, 0, 0)
      k.box(0.12, 0.17, 0.02, '#8A4B34', 0, 0, 0.2)
      for (const s of [-1, 1]) k.box(0.1, 0.1, 0.02, '#7CC4DC', s * 0.19, 0.09, 0.2)
      k.at(0, 0, Math.PI / 2, 1, () => k.roof(0.58, 0.22, 0.74, tiles, 0, 0.24, 0))
      k.box(0.7, 0.03, 0.12, '#E9C99A', 0, 0.2, 0.27)
      for (const s of [-1, 1]) k.box(0.025, 0.2, 0.025, '#8A5A3C', s * 0.3, 0, 0.31)
    })
  cottage(-3.35, 2.4, 0.9, 1.2, '#D8583C')
  cottage(-2.35, 3.5, 0.25, 1.12, '#C74A36')
  k.at(-3.35, 3.45, 0.12, 1, () => {
    k.box(0.95, 0.025, 0.7, '#C9A46A', 0, 0, 0)
    for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) k.put(new ConeGeometry(0.038, 0.1, 3), j % 2 ? '#A7D84B' : '#8CC63F', -0.38 + j * 0.108, 0.07, -0.27 + i * 0.108)
  })
  k.at(-2.6, 2.82, 0.4, 1, () => k.put(new ConeGeometry(0.15, 0.3, 9), '#F0C24B', 0, 0.15, 0))
  k.at(-3.0, 3.0, 2.2, 1, () => {
    k.box(0.2, 0.1, 0.1, '#6B5E77', 0, 0.06, 0)
    k.box(0.08, 0.08, 0.08, '#6B5E77', 0.13, 0.1, 0)
    k.box(0.02, 0.02, 0.17, '#F3E3C6', 0.13, 0.17, 0)
    for (const a of [-0.07, 0.07]) for (const b of [-0.03, 0.03]) k.box(0.025, 0.07, 0.025, '#564A63', a, 0, b)
  })
}

/** Chợ: sạp và ô che, thấp để không che hồ. */
function market(k: Kit) {
  const stall = (x: number, z: number, turn: number, awning: string, goods: string[]) =>
    k.at(x, z, turn, 1.18, () => {
      k.box(0.42, 0.13, 0.2, '#B9794E', 0, 0, 0)
      for (let i = 0; i < 4; i++) k.put(new IcosahedronGeometry(0.04, 0), goods[i % goods.length]!, -0.14 + i * 0.094, 0.16, 0.02)
      for (const s of [-1, 1]) k.box(0.018, 0.36, 0.018, '#8A5A3C', s * 0.2, 0, -0.08)
      for (let i = 0; i < 5; i++) k.box(0.092, 0.02, 0.32, i % 2 ? '#FFF6E6' : awning, -0.184 + i * 0.092, 0.35, 0.02, 0.22)
    })
  stall(2.25, 3.6, 0, '#E8476A', ['#FF8A1F', '#FFD02E'])
  stall(2.86, 3.6, 0, '#3E8EE0', ['#7BD389', '#E23B3B'])
  stall(3.6, 2.95, -Math.PI / 2 + 3.14, '#FFB829', ['#FF6B8B', '#C9B6F2'])
  stall(3.6, 2.35, -Math.PI / 2 + 3.14, '#35A56B', ['#FF8A1F', '#8CC63F'])
  const parasol = (x: number, z: number, color: string) => {
    k.pole(0.01, 0.01, 0.3, '#8A5A3C', x, 0, z, 5)
    for (let i = 0; i < 8; i++) k.put(new ConeGeometry(0.21, 0.09, 1, 1, false, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? color : '#FFF6E6', x, 0.33, z)
    k.pole(0.075, 0.075, 0.02, '#E9C99A', x, 0.13, z, 8)
    for (const s of [-1, 1]) k.box(0.05, 0.07, 0.05, color, x + s * 0.13, 0, z + 0.05)
  }
  parasol(2.55, 2.75, '#FF7A59')
  parasol(3.05, 2.4, '#5B8DEF')
  parasol(3.05, 3.02, '#F2B632')
}

const TREES: readonly (readonly [number, number, number])[] = [
  [-2.45, -2.2, 1], [-3.75, -3.75, 0.9], [-2.0, -2.7, 0.8], [-3.75, -2.55, 0.9], [-1.2, -3.6, 0.95], [-0.6, -3.75, 0.8], [0.62, -3.6, 1],
  [1.15, -3.75, 0.75], [1.4, -2.75, 0.9], [2.25, -2.05, 0.8], [4.05, -3.95, 0.7], [3.85, -1.0, 0.9], [2.95, -1.2, 0.75], [3.85, -0.6, 0.8],
  [3.7, 0.7, 0.9], [3.9, 1.3, 0.8], [3.15, 1.35, 0.7], [1.2, 3.75, 0.8], [1.75, 3.1, 0.7], [0.6, 3.85, 0.65], [-0.7, 3.8, 0.7],
  [-1.3, 3.35, 0.8], [-3.85, 1.45, 0.85], [-3.1, 1.75, 0.7], [-3.8, 0.65, 0.9], [-3.75, -0.65, 0.95], [-3.2, -1.25, 0.75], [-3.85, -1.4, 0.8],
]
const PALMS = [[-1.85, 3.75, 1], [-3.9, 2.05, 0.95], [-1.9, 2.7, 0.8], [-3.85, 3.0, 0.85], [1.9, 2.35, 0.75], [3.95, 3.75, 0.8], [2.75, -1.75, 0.7]] as const

function plants(k: Kit) {
  // Cây sát mép lùi vào cho khỏi mọc trên đường.
  const inside = (v: number, most: number) => Math.min(most, Math.max(-most, v))
  TREES.forEach(([x, z, size], i) => tree(k, inside(x, 3.82), inside(z, 3.82), size, i % 9 === 4 ? '#FF9EBB' : i % 9 === 7 ? '#FFB74A' : GREENS[i % 4]!))
  for (const [x, z, size] of PALMS) palm(k, inside(x, 3.7), inside(z, 3.7), size)
  // Dãy số cố định: hoa cỏ nằm đúng một chỗ ở mọi máy.
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0, n = 0; i < 600 && n < 70; i++) {
    const x = (random() * 2 - 1) * 4.2
    const z = (random() * 2 - 1) * 4.2
    const onPath = Math.hypot(x, z) < LAKE + 0.55 || Math.abs(x) < 0.32 || Math.abs(z) < 0.32
    if (onPath || (Math.abs(x) > 1.9 && Math.abs(z) > 1.9 && random() < 0.7)) continue
    if (Math.max(Math.abs(x), Math.abs(z)) > ROAD - ROAD_WIDTH / 2 - 0.08) continue
    n++
    if (n % 3) k.put(new TetrahedronGeometry(0.04, 0), ['#FF7FA6', '#FFE27A', '#FFF6E6'][(n % 4) % 3]!, x, 0.02, z)
    else k.put(new IcosahedronGeometry(0.072, 0), GREENS[n % 4]!, x, 0.04, z)
  }
}

/** Bờ đá, đèn quanh hồ, sen, thiên nga, thuyền, cầu gỗ. */
function lakeside(k: Kit) {
  for (let i = 0; i < 52; i++) {
    const a = (i / 52) * TAU
    k.box(0.25, 0.1, 0.13, i % 2 ? '#E9E2EF' : '#D3C9E2', Math.sin(a) * (LAKE + 0.02), -0.03, Math.cos(a) * (LAKE + 0.02), 0, a)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.39
    const x = Math.sin(a) * (LAKE + 0.5)
    const z = Math.cos(a) * (LAKE + 0.5)
    k.pole(0.012, 0.016, 0.36, '#4A3A78', x, 0, z, 6)
    k.put(new IcosahedronGeometry(0.042, 0), '#FFE08A', x, 0.38, z)
  }
  for (const [a, r, size] of [[0.5, 2.0, 1], [0.68, 1.82, 0.8], [0.36, 1.8, 0.7], [2.5, 2.02, 1], [2.72, 1.86, 0.75], [4.15, 2.0, 1], [4.32, 1.8, 0.7], [4.0, 1.82, 0.8], [5.6, 2.05, 0.8], [1.7, 2.05, 0.75]] as const) {
    const x = Math.sin(a) * r
    const z = Math.cos(a) * r
    k.put(new CylinderGeometry(0.15 * size, 0.15 * size, 0.012, 14, 1, false, a, 5.7), '#4DB56A', x, -0.032, z)
    if (size > 0.9)
      for (let i = 0; i < 6; i++) {
        const b = i * 1.047
        k.put(new ConeGeometry(0.03, 0.1, 4), '#FF9EC4', x + Math.sin(b) * 0.04, 0, z + Math.cos(b) * 0.04, Math.cos(b) * 0.5, 0, -Math.sin(b) * 0.5)
      }
  }
  k.at(Math.sin(5.15) * 1.85, Math.cos(5.15) * 1.85, 0.6, 1, () => {
    k.put(new SphereGeometry(0.13, 10, 6), '#FFFDF6', 0, -0.02, 0)
    k.put(new TorusGeometry(0.07, 0.02, 5, 10, 3.6), '#FFFDF6', 0.12, 0.1, 0, 0, 0, -0.6)
    k.box(0.05, 0.025, 0.03, '#FF8A1F', 0.19, 0.13, 0)
  })
  k.at(Math.sin(1.15) * 1.88, Math.cos(1.15) * 1.88, -0.4, 1, () => {
    k.box(0.34, 0.07, 0.14, '#B5653C', 0, -0.06, 0)
    k.box(0.12, 0.02, 0.15, '#FFC93C', 0, 0.08, 0)
    for (const s of [-1, 1]) k.box(0.014, 0.1, 0.014, '#7A4B3A', s * 0.05, 0, 0)
  })
  k.at(0, 0, Math.PI, 1, () => {
    k.box(0.34, 0.035, 0.62, '#C98A58', 0, -0.005, 2.02)
    for (const s of [-1, 1]) for (const z of [1.74, 2.05]) k.box(0.03, 0.14, 0.03, '#8A5A3C', s * 0.16, -0.05, z)
  })
}

export function buildTown(): BufferGeometry {
  const k = new Kit()
  ground(k)
  road(k)
  street(k)
  fair(k)
  village(k)
  market(k)
  plants(k)
  lakeside(k)
  return k.merge()
}
