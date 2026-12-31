import { BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments, Mesh, PlaneGeometry, Vector3 } from 'three'
import { ROAD_Z } from '../board/layout'
import { HANGING, STILL, dealer, detail, drawing, matter, quiet, spread, type Put } from './matter'
import { model } from './models'
import { fitText } from './ink'
import type { Kit } from './kit'

const { PI, sin, cos } = Math
/** Đình nằm sau đường, quay mặt về bàn. */
export const HALL_Z = -20.1
const HALL = 0.4
/** Hàng trụ, lư hương trước sân đình. */
export const GATE_Z = ROAD_Z[0] - 0.75

/** Biển chữ vàng, mỗi dòng một chữ khi là câu đối. */
function plaque(text: string, width: number, height: number, pixels = 1024, metalness = 0): Mesh {
  const map = drawing(pixels, Math.round((pixels * height) / width), (g, w, h) => {
    g.fillStyle = '#ffcf5a'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const lines = text.split('\n')
    lines.forEach((line, i) => fitText(g, line, w / 2, (h * (i + 0.53)) / lines.length, w * 0.96, (h / lines.length) * 0.74))
  })
  return quiet(new Mesh(new PlaneGeometry(width, height), matter({ map, transparent: true, roughness: 0.4, metalness }, { packed: false, glow: 'totalEmissiveRadiance += diffuseColor.rgb * 0.35;' })))
}

export function hall(kit: Kit) {
  const house = new Group()
  const body = quiet(new Mesh(model('dinh', detail.light), STILL))
  body.castShadow = body.receiveShadow = true
  const sign = plaque('ĐÌNH LÀNG CHÁY TÚI', 6, 0.9, 1024, 0.3)
  sign.position.set(0, 6.98, 8.95)
  sign.rotation.x = 0.12
  house.add(body, sign)
  for (const [x, text] of [[-6.2, 'TIỀN\nVÀO\nNHƯ\nNƯỚC'], [6.2, 'TIỀN\nRA\nNHỎ\nGIỌT'], [-2.4, 'ĂN\nTẾT\nTHẬT\nTO'], [2.4, 'TRẢ\nTHUÊ\nTHẬT\nNHỎ']] as const) {
    const verse = plaque(text, 0.5, 2.6, 128)
    verse.position.set(x, 4.1, 8.97)
    house.add(verse)
  }
  house.position.set(0, -0.12, HALL_Z)
  house.scale.setScalar(HALL)
  house.userData.rises = true
  const all = kit.layer('town')
  all.add(house)
  const put = (name: string, puts: readonly Put[]) => all.add(...spread(name, puts, STILL, true))
  put('trubieu', [[-8.6, -0.12, GATE_Z, 0, 0.4], [8.6, -0.12, GATE_Z, 0, 0.4]])
  put('trubieu2', [[-10.2, -0.12, GATE_Z, 0, 0.4], [10.2, -0.12, GATE_Z, 0, 0.4]])
  put('lu', [[0, -0.12, ROAD_Z[0] - 0.55, 0, 0.36]])
  put('nguqua', [[-0.95, -0.12, ROAD_Z[0] - 0.6, 0, 0.34], [0.95, -0.12, ROAD_Z[0] - 0.6, 0, 0.34]])
  for (const x of [-8.6, 8.6]) {
    kit.glow('always', x, 3.35, GATE_Z + 0.35, 1.5)
    kit.pool('always', x, GATE_Z, 3, 0.7)
  }
  for (const x of [-5, -1.9, 1.9, 5]) {
    kit.glow('always', x, 1.5, HALL_Z + 3.6, 2)
    kit.pool('always', x, HALL_Z + 4, 4, 0.8)
  }
  kit.pool('always', 0, HALL_Z - 1, 8, 0.35)
  for (let i = 0; i < 5; i++) kit.glow('always', -0.2 + 0.1 * i, 0.85, ROAD_Z[0] - 0.55, 0.35)
}

const HOUSE = 0.31
const SHOPS = ['BÚN QUÁT', 'TRÀ ĐÁ', 'MÌ GÓI', 'TẠP HOÁ TẾT', 'VÀNG BẠC', 'PHỞ HẾT TIỀN', 'MỨT GỪNG', 'ÁO DÀI', 'CÂU ĐỐI', 'PHÁO GIẤY', 'BÁNH CHƯNG', 'LÌ XÌ']

/** Hai dãy phố cổ dọc bàn, phố ngang hai đầu đường, nhà nhỏ phía sau, dây đèn lồng ngang phố. */
export function street(kit: Kit) {
  const all = kit.layer('town')
  const random = dealer(11)
  const between = (a: number, b: number) => a + (b - a) * random()
  const fronts: Put[][] = [[], [], [], [], [], []]
  const lanterns: Put[][] = [[], [], [], []]
  const position: number[] = []
  const uv: number[] = []
  const normal: number[] = []
  const index: number[] = []
  let n = 0
  const house = (x: number, z: number, turn: number) => {
    const i = n++
    fronts[i % 6]!.push([x, -0.12, z, turn, HOUSE])
    const [c, s] = [cos(turn), sin(turn)]
    const at = (a: number, b: number) => [x + (a * c + b * s) * HOUSE, z + (-a * s + b * c) * HOUSE] as const
    // Biển hiệu trên mái hiên.
    const [sx, sz] = at(0, 4.72)
    const sy = (3.15 + (i % 2 ? 0.33 : 0.29)) * HOUSE - 0.12
    const shop = (i * 5) % 12
    const [w, h] = [1.15 * HOUSE, 0.27 * HOUSE]
    const [u, v] = [(shop % 3) / 3, 1 - (Math.floor(shop / 3) * 64 + (i % 3 === 1 ? 256 : 0)) / 512]
    for (const [a, b, p, q] of [[-w, -h, 0, 1], [w, -h, 1, 1], [w, h, 1, 0], [-w, h, 0, 0]] as const) {
      position.push(sx + a * c, sy + b, sz - a * s)
      uv.push(u + p / 3, v - q / 8)
      normal.push(s, 0, c)
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
    for (const side of [-1, 1]) {
      const [lx, lz] = at(side * 1.55, 5.05)
      lanterns[(i + Number(side > 0)) % 4]!.push([lx, 2.15 * HOUSE - 0.13, lz, 0, 0.27])
      kit.glow('lanterns', lx, 2.15 * HOUSE - 0.1, lz, 0.75, 1)
    }
    const [px, pz] = at(0, 5.4)
    kit.pool('always', px, pz, 1.7, 0.55)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 16; j++) house(side * 10.7, -8.6 + j * 1.45, (-side * PI) / 2)
    for (let j = 0; j < 8; j++) house(side * (13.2 + j * 1.45), ROAD_Z[0] - 2.1, 0)
    for (let j = 0; j < 7; j++) house(side * (12.9 + j * 1.45), ROAD_Z[1] + 1.65, PI)
  }
  fronts.forEach((puts, k) => all.add(...spread(`nha${k}`, puts, STILL, true)))

  const backs: Put[][] = [[], [], []]
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 14; j++) {
        if (row > 1 && j % 4 === 3) continue
        backs[(j + row) % 3]!.push([side * (14.1 + row * 3.3 + between(-0.15, 0.15)), -0.12, -5.4 + j * 1.5 + 0.5 * (row % 2), ((row % 2 ? -1 : 1) * side * PI) / 2, HOUSE * between(0.95, 1.1)])
      }
    for (let j = 0; j < 7; j++) backs[j % 3]!.push([side * (14 + j * 1.5), -0.12, ROAD_Z[0] - 5.8 - 0.6 * (j % 2), 0, HOUSE])
  }
  backs.forEach((puts, k) => all.add(...spread(`nhanho${k}`, puts, STILL, true)))

  const map = drawing(1536, 512, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    SHOPS.forEach((name, i) => {
      for (const dark of [0, 1]) {
        g.fillStyle = dark ? '#2b2350' : '#b3160f'
        fitText(g, name, (i % 3) * 512 + 256, Math.floor(i / 3) * 64 + 35 + dark * 256, 470, 52)
      }
    })
  })
  const signs = new BufferGeometry()
  signs.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  signs.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  signs.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  signs.setIndex(index)
  all.add(quiet(new Mesh(signs, matter({ map, transparent: true, roughness: 0.5 }, { packed: false }))))

  const wire: number[] = []
  for (const side of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const z = -7.6 + j * 3.1
      hang(wire, new Vector3(side * 7.35, 1.98, z), new Vector3(side * 9.35, 2, z + 0.4), 0.19, 10, (p, i) => {
        if (i % 3 !== 2) return
        lanterns[(i + j) % 4]!.push([p.x, p.y - 0.4, p.z, i, 0.3])
        kit.glow('lanterns', p.x, p.y - 0.28, p.z, 0.95, 1)
      })
      kit.pool('lanterns', side * 8.3, z + 0.2, 2.2, 0.6)
    }
  const hung = kit.layer('lanterns')
  hung.add(wires(wire, '#3a2a1a'))
  lanterns.forEach((puts, k) => hung.add(...spread(`den${k}`, puts, HANGING)))
}

/** Dây võng từ `a` tới `b`: thêm từng đoạn vào `into`, gọi `visit` ở mỗi mốc. */
export function hang(into: number[], a: Vector3, b: Vector3, sag: number, steps: number, visit?: (p: Vector3, i: number) => void) {
  let before: Vector3 | null = null
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const p = a.clone().lerp(b, t)
    p.y -= sag * 4 * t * (1 - t)
    if (before) into.push(...before.toArray(), ...p.toArray())
    before = p
    visit?.(p, i)
  }
}
export function wires(points: readonly number[], color: string): LineSegments {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  return quiet(new LineSegments(shape, new LineBasicMaterial({ color })))
}
