import { BufferGeometry, CylinderGeometry, InstancedMesh, LatheGeometry, Mesh, PlaneGeometry, TorusGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BEND_Z, ROAD_Z } from '../board/layout'
import { HANGING, STILL, detail, drawing, many, matrixOf, matter, quiet, smooth, type Put } from './matter'
import { model } from './models'
import { HALL_Z, hang, wires } from './homes'
import { tinted, type Kit } from './kit'

const { PI, sin, cos, abs, hypot } = Math
const POST = 0.36
/** Cây đèn: x, z, xoay (cờ ngả về phía này), cờ bay dọc hay ngang, cờ Tổ quốc hay cờ hội. */
type Post = readonly [x: number, z: number, turn: number, wave: 0 | 1, flag: 0 | 1]
const POSTS: Post[] = []
/** Cột đèn dọc hai cánh bàn. */
const ALONG = [-8.7, -5.3, -1.9, 1.5, 4.9]
for (const side of [-1, 1]) {
  for (const z of ALONG) POSTS.push([side * 7.35, z, side > 0 ? PI : 0, 0, 0])
  POSTS.push([side * 6.3, BEND_Z + 5, side > 0 ? PI - 0.67 : 0.67, 0, 0])
  for (const x of [3.05, 7.3, 11, 14.6]) POSTS.push([side * x, ROAD_Z[1] + 0.22, PI / 2, 1, 1], [side * x, ROAD_Z[0] - 0.22, -PI / 2, 1, 0])
}

/** Tách đôi lồng đèn đỏ khỏi cột: chúng chỉ treo từ 28 tháng Chạp. */
function splitPost(): [post: BufferGeometry, lanterns: BufferGeometry] {
  const shape = model('cotden', detail.light)
  const at = shape.attributes.position!
  const index = shape.index!.array
  const [post, hung]: [number[], number[]] = [[], []]
  for (let i = 0; i < index.length; i += 3) {
    const corners = [index[i]!, index[i + 1]!, index[i + 2]!]
    const mid = (get: (v: number) => number) => corners.reduce((sum, v) => sum + get(v), 0) / 3
    const y = mid((v) => at.getY(v))
    const lantern = hypot(mid((v) => at.getX(v)), mid((v) => at.getZ(v))) > 0.36 && y > 2.9 && y < 5.1
    ;(lantern ? hung : post).push(...corners)
  }
  return [post, hung].map((list) => {
    const part = new BufferGeometry()
    for (const [name, value] of Object.entries(shape.attributes)) part.setAttribute(name, value)
    part.setIndex(list)
    return part
  }) as [BufferGeometry, BufferGeometry]
}

/** Cờ đỏ sao vàng nửa trên, cờ hội năm màu viền răng nửa dưới. */
const flags = () =>
  drawing(512, 768, (g) => {
    g.fillStyle = '#d81a14'
    g.fillRect(0, 0, 512, 384)
    g.fillStyle = '#ffe11a'
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const [a, r] = [(i * PI) / 5 - PI / 2, i % 2 ? 46 : 118]
      g.lineTo(256 + r * cos(a), 192 + r * sin(a))
    }
    g.fill()
    g.translate(0, 384)
    g.fillStyle = '#d8201a'
    const tooth = (...points: readonly (readonly [number, number])[]) => {
      g.beginPath()
      for (const [x, y] of points) g.lineTo(x, y)
      g.fill()
    }
    for (let i = 0; i < 12; i++) for (const [y, dy] of [[26, -26], [358, 26]] as const) tooth([24 + i * 39, y], [63 + i * 39, y], [44 + i * 39, y + dy])
    for (let i = 0; i < 9; i++) tooth([488, 26 + i * 37], [488, 63 + i * 37], [512, 44 + i * 37])
    ;['#2b8f4a', '#ffcf1e', '#2d5fc0', '#f4f1e6', '#d8201a'].forEach((color, i) => {
      g.fillStyle = color
      g.fillRect(i * 50, 26 + i * 34, 488 - i * 100, 332 - i * 68)
    })
  })

/** Hình lá cờ treo ở đầu sào ngả ra, `wave` là hướng bay. */
function cloth(wave: 0 | 1, flag: 0 | 1): PlaneGeometry {
  const shape = new PlaneGeometry(1, 1, detail.light ? 7 : 12, detail.light ? 2 : 5)
  const [at, uv] = [shape.attributes.position!, shape.attributes.uv!]
  const pole = new Vector3(2.45, 2.4, 0).normalize()
  const wind = wave ? new Vector3(0, -0.22, 0.975) : new Vector3(0.83, -0.56, 0)
  const p = new Vector3()
  for (let i = 0; i < at.count; i++) {
    const [u, v] = [uv.getX(i), 1 - uv.getY(i)]
    p.set(2.55, 6.75, 0).addScaledVector(pole, -0.12 - v * 1.75).addScaledVector(wind, u * 2.5)
    at.setXYZ(i, p.x, p.y - 0.3 * u * u, p.z)
    uv.setXY(i, u, 1 - (flag + v) / 2)
  }
  shape.computeVertexNormals()
  return shape
}

/** Cây đèn treo cờ, cờ ngả vào giữa. Trả về hàm cho cờ bung ra: 0 là cuộn, 1 là bay. */
export function posts(kit: Kit): (open: number) => void {
  const places = POSTS.map(([x, z, turn]): Put => [x, -0.12, z, turn, POST])
  const [post, hung] = splitPost()
  const all = kit.layer('always')
  kit.layer('town').add(many(post, places, STILL, true))
  kit.layer('lanterns').add(many(hung, places))
  const map = flags()
  const rows = ([0, 1] as const).flatMap((wave) => {
    const material = matter(
      { map, alphaTest: 0.5, roughness: 0.85 },
      {
        packed: false,
        move: `float ripple = sin(uv.x * 7.0 - uTime * 3.6 + seed) * uv.x; transformed.${wave ? 'x' : 'z'} += 0.22 * ripple; transformed.y += 0.06 * sin(uv.x * 5.0 - uTime * 2.7 + seed) * uv.x;`,
        glow: 'totalEmissiveRadiance += diffuseColor.rgb * uNight * uLamps * 0.16;',
      },
    )
    return ([0, 1] as const).flatMap((flag) => {
      const own = POSTS.flatMap((p, i) => (p[3] === wave && p[4] === flag ? [i] : []))
      if (own.length === 0) return []
      const mesh = many(cloth(wave, flag), own.map((i) => places[i]!), material)
      mesh.frustumCulled = false
      all.add(mesh)
      return [{ mesh, own }]
    })
  })
  for (const [x, z, turn] of POSTS) {
    const [c, s] = [cos(turn), sin(turn)]
    kit.glow('always', x, 6.45 * POST - 0.12, z, 1.7)
    for (const e of [-1, 1]) kit.glow('always', x + s * 0.98 * e * POST, 5.85 * POST - 0.12, z + c * 0.98 * e * POST, 1.25)
    kit.pool('always', x + 0.5 * c, z - 0.5 * s, 3.1, 0.95)
    kit.shade('always', x, z, 0.32)
  }
  return (open) => {
    for (const { mesh, own } of rows) {
      own.forEach((i, j) => {
        const [x, z, turn] = POSTS[i]!
        const k = Math.max(0.001, smooth(0, 1, open * 1.7 - i * 0.02))
        mesh.setMatrixAt(j, matrixOf([x, -0.12 + 6.4 * POST * (1 - k), z, turn, POST * k]))
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}

/** Thân lụa có gọng tre: mặt cắt xoay tròn, phồng giữa các gọng. */
function silk(cut: readonly (readonly [r: number, y: number])[], ribs: number, color: string): BufferGeometry {
  const shape = new LatheGeometry(cut.map(([r, y]) => new Vector2(r, y)), ribs * (detail.light ? 1 : 2))
  const at = shape.attributes.position!
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i), at.getZ(i)]
    const k = 0.94 + 0.06 * abs(cos((Math.atan2(z, x) * ribs) / 2))
    at.setX(i, x * k)
    at.setZ(i, z * k)
  }
  shape.computeVertexNormals()
  return tinted(shape, color, { rough: 0.45, shine: /^#(e3|d8)/.test(color) ? 0.2 : 0.3 })
}
const brass = (shape: BufferGeometry) => tinted(shape, '#e8b040', { rough: 0.35, metal: 0.7, shine: 0.1 })
const tassel = (y: number, color: string) => [brass(new CylinderGeometry(0.13, 0.13, 0.12, 6).translate(0, y - 0.06, 0)), tinted(new CylinderGeometry(0.11, 0.17, 0.72, 6).translate(0, y - 0.48, 0), color, { rough: 0.7, shine: 0.16 })]
const caps = (low: number, high: number, r: number) => [
  brass(new CylinderGeometry(r * 0.9, r, 0.13, 8).translate(0, high, 0)),
  brass(new CylinderGeometry(r, r * 0.9, 0.13, 8).translate(0, low, 0)),
  brass(new CylinderGeometry(0.03, 0.03, 0.5, 4).translate(0, high + 0.28, 0)),
]
/** Mặt cắt hình bầu dục, chừa hai đầu cho nắp. */
const oval = (wide: number, high: number, add = 0) =>
  Array.from({ length: 7 }, (_, i) => {
    const a = -PI / 2 + PI * (0.1 + (0.8 * i) / 6)
    return [cos(a) * wide + add, sin(a) * high] as const
  })
const SHAPES = {
  round: (color: string) => [silk(oval(1.02, 0.82), 8, color), ...caps(-0.8, 0.8, 0.36), ...tassel(-0.86, '#ffc83d')],
  garlic: (color: string) => [silk([[0.3, -0.92], [0.62, -0.74], [0.92, -0.36], [0.98, 0], [0.8, 0.36], [0.5, 0.66], [0.32, 0.96]], 8, color), ...caps(-0.94, 0.98, 0.32), ...tassel(-1, '#e8261c')],
  diamond: (color: string) => [silk([[0.24, -1.05], [0.6, -0.5], [0.94, 0], [0.6, 0.5], [0.24, 1.05]], 6, color), ...caps(-1.06, 1.06, 0.27), ...tassel(-1.12, '#ffc83d')],
  gourd: (color: string) => [silk(oval(0.72, 1.2, 0.04), 8, color), ...caps(-1.16, 1.16, 0.3), ...tassel(-1.22, '#ffc83d')],
}
const KINDS = [['round', '#e3231a'], ['garlic', '#ffab24'], ['round', '#e3231a'], ['diamond', '#ff6a2a'], ['gourd', '#d81e2c'], ['garlic', '#e83f7c'], ['round', '#ffb92e'], ['diamond', '#2fa58c']] as const

/** Lồng đèn Tết: dây đèn dọc hai cánh, cổng đèn vào sân, hàng đèn hiên đình. */
export function lanterns(kit: Kit) {
  const puts: Put[][] = KINDS.map(() => [])
  const wire: number[] = []
  const add = (x: number, y: number, z: number, size: number, kind: number) => {
    puts[kind]!.push([x, y - 1.05 * size, z, (x * 3 + z) % 6, size])
    kit.glow('lanterns', x, y - 1.05 * size, z, 4 * size, 1)
  }
  const string = (a: Vector3, b: Vector3, count: number, sag: number, kind: (i: number) => number) => {
    hang(wire, a, b, sag, 16)
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count
      const p = a.clone().lerp(b, t)
      add(p.x, p.y - sag * 4 * t * (1 - t), p.z, 0.19, kind(i))
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 7.35
    for (let j = 0; j < 4; j++) {
      string(new Vector3(x, 1.72, ALONG[j]!), new Vector3(x, 1.72, ALONG[j + 1]!), 4, 0.13, (i) => (i * 3 + j * 2 + Number(side > 0)) % 8)
      kit.pool('lanterns', side * 7.2, (ALONG[j]! + ALONG[j + 1]!) / 2, 2.4, 0.5)
    }
    string(new Vector3(x, 1.72, 4.9), new Vector3(side * 6.3, 1.72, BEND_Z + 5), 6, 0.18, (i) => (i * 5 + 2) % 8)
  }
  // Cổng: hai trụ đỏ, xà cong, đèn lớn ở giữa.
  const z = ROAD_Z[1] + 0.12
  const red = { rough: 0.35 }
  const frame = [-1, 1].flatMap((side) => [
    tinted(new CylinderGeometry(0.06, 0.075, 2.7, 10).translate(side * 1.9, 1.23, z), '#b3160f', red),
    ...[0.1, 1.2, 2.45].map((y) => brass(new CylinderGeometry(0.09, 0.09, 0.07, 10).translate(side * 1.9, y, z))),
  ])
  frame.push(tinted(new TorusGeometry(1.9, 0.05, 6, 32, PI).scale(1, 0.32, 1).translate(0, 2.55, z), '#b3160f', red), brass(new CylinderGeometry(0.03, 0.03, 3.8, 6).rotateZ(PI / 2).translate(0, 2.5, z)))
  const gate = quiet(new Mesh(mergeGeometries(frame), STILL))
  gate.castShadow = true
  for (let i = 0; i < 7; i++) {
    const x = -1.5 + i * 0.5
    add(x, 2.5 + 0.61 * Math.sqrt(1 - (x / 1.9) ** 2) * (i % 2 ? 0 : 0.6), z, i === 3 ? 0.27 : 0.17, i === 3 ? 0 : [6, 0, 5][i % 3]!)
  }
  kit.pool('lanterns', 0, z, 2.8, 0.7)
  for (let i = 0; i < 11; i++) if (i !== 5) add(-4.6 + i * 0.92, 2.72, HALL_Z + 3.72, 0.24, i % 2 ? 0 : 6)
  for (const x of [-0.62, 0.62]) add(x, 2.72, HALL_Z + 3.72, 0.24, 0)
  const layer = kit.layer('lanterns')
  layer.add(gate, wires(wire, '#4a2214'))
  KINDS.forEach(([shape, color], i) => {
    if (puts[i]!.length > 0) layer.add(many(mergeGeometries(SHAPES[shape](color)), puts[i]!, HANGING) satisfies InstancedMesh)
  })
}
