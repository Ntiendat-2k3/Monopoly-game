import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, InstancedMesh, Mesh, Vector3 } from 'three'
import { BEND_Z, ROAD_Z, TIP_Z } from '../board/layout'
import { blobs, tinted } from './kit'
import { LIVELY, STILL, detail, matrixOf, quiet } from './matter'
import { model } from './models'

const { PI, sin, cos, abs, max, min, atan2 } = Math
const Y = -0.1

/* Rồng múa trên đường trước đình: hai làn dọc đường, vòng ở hai đầu, chừa làn sát sân cho quân đi. */
const HALF = 6
const [NEAR, FAR] = [ROAD_Z[1] - 1.18, ROAD_Z[0] + 0.72]
const R = (NEAR - FAR) / 2
const MID = (NEAR + FAR) / 2
const ROUND = 4 * HALF + 2 * PI * R
type Way = readonly [x: number, z: number, dx: number, dz: number]
function road(s: number): Way {
  s = ((s % ROUND) + ROUND) % ROUND
  if (s < 2 * HALF) return [-HALF + s, NEAR, 1, 0]
  s -= 2 * HALF
  if (s < PI * R) {
    const a = PI / 2 - s / R
    return [HALF + R * cos(a), MID + R * sin(a), sin(a), -cos(a)]
  }
  s -= PI * R
  if (s < 2 * HALF) return [HALF - s, FAR, -1, 0]
  const a = -PI / 2 - (s - 2 * HALF) / R
  return [-HALF + R * cos(a), MID + R * sin(a), sin(a), -cos(a)]
}

const RINGS = 62
const SIDES = 9
const LONG = 7.4
const BEARERS = 7

export function dragon() {
  const rim = RINGS * SIDES
  const count = rim + (RINGS - 1) * 3
  const shape = new BufferGeometry()
  const place = new Float32Array(count * 3)
  const facing = new Float32Array(count * 3)
  shape.setAttribute('position', new BufferAttribute(place, 3))
  shape.setAttribute('normal', new BufferAttribute(facing, 3))
  const index: number[] = []
  for (let i = 0; i < RINGS - 1; i++) {
    for (let j = 0; j < SIDES; j++) {
      const [a, b] = [i * SIDES + j, i * SIDES + ((j + 1) % SIDES)]
      index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES)
    }
    index.push(rim + i * 3, rim + i * 3 + 1, rim + i * 3 + 2)
  }
  shape.setIndex(index)
  tinted(shape, '#d8201a', { rough: 0.42, metal: 0.15 })
  const { aC, aT, aX } = shape.attributes as Record<'aC' | 'aT' | 'aX', BufferAttribute>
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j < SIDES; j++) {
      const v = i * SIDES + j
      aT.setXY(v, (j / SIDES) * 5.8, i * 0.42)
      // Vân vẩy, khoang đỏ khoang vàng.
      aX.setZ(v, 1)
      const [r, g, b] = ((i >> 1) % 2 ? [246, 190, 52] : [225, 60, 38]).map((c) => c * (i % 2 ? 1 : 0.82))
      ;(aC.array as Uint8Array).set([r!, g!, b!], v * 4)
    }
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < 3; j++) (aC.array as Uint8Array).set(i % 2 ? [255, 140, 40] : [255, 226, 90], (rim + i * 3 + j) * 4)

  const body = quiet(new Mesh(shape, STILL))
  body.position.y = Y
  const jaw = new Mesh(model('rongham', detail.light), STILL)
  const head = new Group().add(new Mesh(model('rongdau', detail.light), STILL), jaw)
  head.scale.setScalar(0.42)
  head.traverse(quiet)
  const men = quiet(new InstancedMesh(model('ngtrong', detail.light), LIVELY, BEARERS))
  const poles = quiet(new InstancedMesh(tinted(new CylinderGeometry(0.014, 0.014, 1, 6), '#e8c890'), STILL, BEARERS))
  const unders = blobs(0.62, BEARERS)
  const root = new Group().add(body, head, men, poles, unders)
  for (const m of [body, men, poles, unders]) m.frustumCulled = false

  const spine = Array.from({ length: RINGS }, () => new Vector3())
  const [ahead, side, up, sky] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(0, 1, 0)]
  return {
    root,
    move(t: number) {
      const s = t * 1.05
      for (let i = 0; i < RINGS; i++) {
        const q = s - LONG + (i / (RINGS - 1)) * LONG
        const [x, z, dx, dz] = road(q)
        const w = 0.34 * sin(q * 2.1 - t * 2.2)
        spine[i]!.set(x - dz * w, 0.92 + 0.26 * sin(q * 1.9 - t * 3.4) + max(0, 0.03 * (i - RINGS + 9)), z + dx * w)
      }
      for (let i = 0; i < RINGS; i++) {
        const p = spine[i]!
        const r = 0.175 * min(1, 0.2 + i / 16) * (i > RINGS - 4 ? 0.86 : 1)
        ahead.subVectors(spine[min(i + 1, RINGS - 1)]!, spine[max(i - 1, 0)]!).normalize()
        side.crossVectors(ahead, sky).normalize()
        up.crossVectors(side, ahead)
        for (let j = 0; j < SIDES; j++) {
          const a = (j / SIDES) * 2 * PI - PI / 2
          const [c, d] = [cos(a), sin(a)]
          const [nx, ny, nz] = [side.x * c + up.x * d, side.y * c + up.y * d, side.z * c + up.z * d]
          const o = (i * SIDES + j) * 3
          facing[o] = nx
          facing[o + 1] = ny
          facing[o + 2] = nz
          place[o] = p.x + nx * r
          place[o + 1] = p.y + ny * r
          place[o + 2] = p.z + nz * r
        }
        if (i === RINGS - 1) break
        // Vây lưng.
        for (let q = 0; q < 3; q++) {
          const [a, h] = [[-0.05, 0.07, -0.06][q]!, q === 2 ? 2 * r + 0.05 : 0.92 * r]
          const o = (rim + i * 3 + q) * 3
          place[o] = p.x + ahead.x * a + up.x * h
          place[o + 1] = p.y + ahead.y * a + up.y * h
          place[o + 2] = p.z + ahead.z * a + up.z * h
          facing[o] = side.x
          facing[o + 1] = side.y + 0.6
          facing[o + 2] = side.z
        }
      }
      shape.attributes.position!.needsUpdate = shape.attributes.normal!.needsUpdate = true
      const tip = spine[RINGS - 1]!
      ahead.subVectors(tip, spine[RINGS - 4]!).normalize()
      head.position.copy(tip).addScaledVector(ahead, 0.16)
      head.position.y += Y + 0.06
      head.rotation.set(0, atan2(-ahead.z, ahead.x), 0.1 * sin(t * 3.1) + ahead.y * 0.6, 'YXZ')
      jaw.rotation.z = -0.16 - 0.14 * max(0, sin(t * 5))
      for (let j = 0; j < BEARERS; j++) {
        const i = 6 + j * 8
        const [p, a, b] = [spine[i]!, spine[i - 1]!, spine[i + 1]!]
        const h = max(0.2, p.y - 0.54)
        men.setMatrixAt(j, matrixOf([p.x, Y, p.z + 0.06, atan2(b.x - a.x, b.z - a.z), 0.36]))
        poles.setMatrixAt(j, matrixOf([p.x, Y + 0.4 + h / 2, p.z, 0, [1, h, 1]]))
        unders.setMatrixAt(j, matrixOf([p.x, Y + 0.012, p.z]))
      }
      for (const m of [men, poles, unders]) m.instanceMatrix.needsUpdate = true
    },
  }
}

/* Rằm tháng Giêng rước kiệu: đi dọc mép trong chữ U, vòng qua đáy, rồi về ngang trước cổng. */
const RIM = 3.86
const TOP = TIP_Z - 0.95
const ARM = BEND_Z - TOP
const LAP = 2 * ARM + PI * RIM + 2 * RIM
function court(s: number): Way {
  s = ((s % LAP) + LAP) % LAP
  if (s < ARM) return [-RIM, TOP + s, 0, 1]
  s -= ARM
  if (s < PI * RIM) {
    const a = PI - s / RIM
    return [RIM * cos(a), BEND_Z + RIM * sin(a), sin(a), -cos(a)]
  }
  s -= PI * RIM
  return s < ARM ? [RIM, BEND_Z - s, 0, -1] : [RIM - (s - ARM), TOP, -1, 0]
}
/** Đi sau kiệu bao xa, lệch sang bên bao nhiêu, cỡ, kiểu: 0 vật, 1 người, 2 cờ. */
type Walker = readonly [along: number, aside: number, size: number, kind: 0 | 1 | 2]

export function palanquin() {
  const size = 0.36
  const crew = new Map<string, Walker[]>()
  const add = (name: string, ...w: Walker) => void (crew.get(name)?.push(w) ?? crew.set(name, [w]))
  add('kieu', 0, 0, size, 0)
  for (const a of [-1, 1]) {
    for (const b of [-2.2, -1.5, 1.5, 2.2]) add('ngkieu', b * size, a * (abs(b) > 2 ? 0.62 : 1) * size, size, 1)
    add('ngkieu', 0.5, a * 0.62, size, 1)
    add('long', 0.62, a * 0.62, size, 0)
    for (const b of [1.7, 2.4]) {
      add('ngkieu', b, a * 0.3, size, 1)
      add('cohoi', b + 0.12, a * 0.3, size, 2)
    }
    for (let i = 0; i < 5; i++) add(`ng${(i * 3 + (a > 0 ? 1 : 0)) % 8}`, -1.35 - i * 0.42, a * 0.22, 0.35, 1)
  }
  const groups = [...crew].map(([name, walkers]) => {
    const mesh = quiet(new InstancedMesh(model(name, detail.light), STILL, walkers.length))
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    // Tự đặt chỗ mỗi khung, không theo kiểu mọc lần lượt của `appear`.
    mesh.userData.free = true
    return { mesh, walkers }
  })
  return {
    parts: groups.map((g) => g.mesh),
    move(t: number) {
      for (const { mesh, walkers } of groups) {
        walkers.forEach(([along, aside, size, kind], i) => {
          const [x, z, dx, dz] = court(4 + t * 0.62 + along)
          const y = -0.12 + (kind ? 0.03 * abs(sin(t * 5 + i * 2.1)) : 0.018 * sin(t * 5))
          mesh.setMatrixAt(i, matrixOf([x + dz * aside, y, z - dx * aside, atan2(dx, dz) + (kind === 2 ? PI / 2 : 0), size]))
        })
        mesh.instanceMatrix.needsUpdate = true
      }
    },
  }
}
