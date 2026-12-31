import { CatmullRomCurve3, Group, Mesh, Vector3 } from 'three'
import { BEND, BEND_Z, TIP_Z, onTile, tilePlacement } from '../board/layout'
import { passing } from '../board/pose'
import { STAND } from './ground'
import { blob } from './kit'
import { detail, matter, quiet, smooth } from './matter'
import { model } from './models'
import { TRAY_Z } from './yard'

const { PI, sin, cos, abs, max, min, atan2 } = Math
const GROUND_Y = -0.1

/** Bốn chân bước, thân nhấp nhô uốn lượn, đầu gật và lắc. */
const DANCE = /* glsl */ `
float head = smoothstep(0.62, 1.0, position.z) * smoothstep(0.5, 0.95, position.y), leg = clamp((0.95 - position.y) / 0.95, 0.0, 1.0) * (1.0 - head);
float step1 = uStep + (position.x > 0.0 ? 3.14159 : 0.0) + (position.z < 0.0 ? 1.4 : 0.0);
transformed.z += leg * 0.36 * sin(step1);
transformed.y += leg * 0.24 * max(0.0, cos(step1)) + (1.0 - leg) * 0.10 * sin(uStep * 2.0 + position.z * 1.7);
transformed.x += 0.16 * sin(uStep + position.z * 1.5) * smoothstep(0.7, -2.0, position.z);
vec3 nod = transformed - vec3(0.0, 1.55, 1.0), c = cos(uHead), s = sin(uHead);
nod = vec3(nod.x * c.z - nod.y * s.z, nod.x * s.z + nod.y * c.z, nod.z);
nod = vec3(nod.x, nod.y * c.x - nod.z * s.x, nod.y * s.x + nod.z * c.x);
nod = vec3(nod.x * c.y + nod.z * s.y, nod.y, -nod.x * s.y + nod.z * c.y);
transformed = mix(transformed, nod + vec3(0.0, 1.55, 1.0), head);`

/** Một con lân hay sư tử. `offset`: lệch nhịp, để hai con không múa giống hệt nhau. */
function lion(name: 'lan' | 'su' | 'xanh', size: number, offset: number) {
  const uniforms = { uStep: { value: offset * 2 }, uHead: { value: new Vector3() } }
  const mesh = quiet(new Mesh(model(name, detail.light), matter({}, { move: DANCE, head: 'uniform float uStep;\nuniform vec3 uHead;', uniforms })))
  mesh.frustumCulled = false
  mesh.scale.setScalar(size)
  const under = blob(1.1, 2.1)
  under.position.y = 0.014
  const root = new Group().add(mesh, under)
  let last = 0
  return {
    root,
    /** `y`: đang nhảy cao bao nhiêu; `pace`: chân bước nhanh bao nhiêu. */
    put(x: number, z: number, turn: number, y: number, pace: number, t: number) {
      const q = t + offset
      uniforms.uStep.value += min(0.1, max(0, t - last)) * pace
      last = t
      root.position.set(x, GROUND_Y, z)
      root.rotation.y = turn
      mesh.position.y = y
      mesh.rotation.x = -min(0.5, y * 0.5)
      under.scale.setScalar(max(0.5, 1 - y * 0.35))
      uniforms.uHead.value.set(0.22 * sin(q * 4.4) - 0.08 + 0.16 * max(0, sin(q * 0.9)) - y * 0.2, 0.55 * sin(q * 1.7) * (0.5 + 0.5 * sin(q * 0.53)), 0.24 * sin(q * 2.9))
    },
  }
}
const [WALK, STANDING, RUN] = [6.4, 2.2, 11]

/** Lối múa trong sân: từ cổng đèn xuống lối giữa, lượn quanh mâm xóc, trở lên. */
const LAP = new CatmullRomCurve3(
  [[-0.55, -9.6], [-0.7, -8], [-0.72, -6.2], [-1.5, -4.85], [-2.35, -3.7], [-2.45, -2.4], [-1.75, -1], [-0.6, -0.42], [0.6, -0.42], [1.75, -1], [2.45, -2.4], [2.35, -3.7], [1.5, -4.85], [0.72, -6.2], [0.7, -8], [0.55, -9.6], [0, -10.15]].map(([x, z]) => new Vector3(x, 0, z)),
  true,
)
const LAP_LONG = LAP.getLength()
type Step = readonly [x: number, z: number, turn: number]
const along = (path: CatmullRomCurve3, u: number): Step => {
  const [p, d] = [path.getPointAt(u), path.getTangentAt(u)]
  return [p.x, p.z, atan2(d.x, d.z)]
}
const lap = (s: number) => along(LAP, (((s / LAP_LONG) % 1) + 1) % 1)

/** Vành sân sát mép trong các ô, ngoài hồ. */
const RIM = BEND - 0.55
/** Từ sân tới trước ô `tile`: vòng qua mâm xóc, men theo mép hồ, không giẫm lên ô hay nhà nào. */
function wayTo([x, z]: Step, tile: number): CatmullRomCurve3 {
  const end = onTile(tile, 0, tilePlacement(tile, 'u').inner === undefined ? -1.55 : -1.3, 'u')
  const side = abs(end.x) > 0.5 ? Math.sign(end.x) : Math.sign(x) || 1
  const points: [number, number][] = [[x, z]]
  if (x * side < 0 && z > TRAY_Z - 2.4) points.push([0, z < TRAY_Z ? -5.4 : -0.35])
  if (end.z > 0.5) {
    points.push([side * (RIM - 0.15), -0.4])
    const last = atan2(end.z - BEND_Z, end.x * side)
    if (end.z > BEND_Z) for (let a = 0; a < last - 0.15; a += 0.3) points.push([side * RIM * cos(a), BEND_Z + RIM * sin(a)])
  }
  points.push([end.x, end.z])
  return new CatmullRomCurve3(points.map(([a, b]) => new Vector3(a, 0, b)), false, 'centripetal')
}
const turned = (a: number, b: number, k: number) => {
  const d = b - a
  return a + (d - 2 * PI * Math.floor(d / (2 * PI) + 0.5)) * k
}

/** Tới nơi, bắt đầu về, về tới sân; giây kể từ lúc rời sân. Chủ nhà mừng tiền ở giây 2,5 (`hit` của `lion`). */
const [THERE, LEAVE, HOME] = [2.1, 3.9, 6.2]
/** Lân xanh đưa quân qua đường xong thì quay về bục trong chừng này. */
const BACK = 3.2
/** Chỗ lân đỡ quân lên lưng và thả quân xuống. */
const [MOUNT, DROP] = [0.1, 0.9]

/** Đoàn múa: lân đỏ và sư tử quanh mâm, lân xanh chờ ở bục cuối cánh trái. */
export function lions() {
  const [red, gold, green] = [lion('lan', 0.6, 0), lion('su', 0.6, 1.7), lion('xanh', 0.54, 3.1)]
  const root = new Group().add(red.root, gold.root, green.root)
  let [s, last] = [0, 0]
  let visit: { start: number; way: CatmullRomCurve3; hops: number; face: number } | null = null
  /** Lân xanh đã thả quân lúc nào, ở đâu */
  let dropped: { at: number; x: number; z: number } | null = null
  const hopping = (t: number, late: number, high: number) => max(0, sin(t * 0.8 + late)) ** 6 * high

  return {
    root,
    /** Sư tử tới nhà ở ô `tile`. */
    visit(tile: number, now: number) {
      const way = wayTo(lap(s), tile)
      visit = { start: now, way, hops: Math.round(way.getLength() / 1.5), face: tilePlacement(tile, 'u').rotation }
    },
    /** Đang có việc riêng ngoài múa quanh sân: mức hình thấp cũng phải vẽ từng khung. */
    busy: () => visit !== null || dropped !== null || performance.now() - passing.at < 200,
    move(t: number, now: number) {
      const dt = min(0.1, max(0, t - last))
      last = t
      if (!visit) s += dt * 0.95
      const [x, z, turn] = lap(s + 9.2)
      red.put(x, z, turn + 0.16 * sin(t * 1.1), visit ? 0 : hopping(t, 0, 0.4), visit ? STANDING : WALK, t)
      if (!visit) {
        const [x, z, turn] = lap(s)
        gold.put(x, z, turn + 0.16 * sin(t * 1.1 + 2.4), hopping(t, 2.4, 0.4), WALK, t)
      } else {
        const v = (now - visit.start) / 1000
        const k = smooth(0, THERE, v) - smooth(LEAVE, HOME, v)
        const [x, z, ahead] = along(visit.way, min(1, max(0, k)))
        const still = v > THERE && v < LEAVE
        const home = v < LEAVE ? ahead : ahead + PI
        const face = v < LEAVE ? turned(turned(lap(s)[2], ahead, smooth(0, 0.3, v)), visit.face, 0.6 * smooth(THERE - 0.4, THERE, v)) : turned(turned(turned(ahead, visit.face, 0.6), home, smooth(LEAVE, LEAVE + 0.4, v)), lap(s)[2], smooth(HOME - 0.4, HOME, v))
        gold.put(x, z, face, still ? max(0, sin((v - THERE) * 4.4)) ** 2 * 0.4 : abs(sin(k * PI * visit.hops)) * 0.38, still ? WALK : RUN, t)
        if (v > HOME) visit = null
      }

      if (now - passing.at < 120) {
        const { f, x, z, turn, hop } = passing
        const riding = f > MOUNT && f < DROP
        if (riding) green.put(x, z, turn, hop, RUN, t)
        else if (f <= MOUNT) green.put(STAND.x, STAND.z, PI, 0.09, WALK, t)
        if (riding) dropped = { at: now, x, z }
      } else if (dropped) {
        // Về bục theo đúng đường cũ.
        const k = (now - dropped.at) / 1000 / BACK
        const lane = dropped.z < TIP_Z ? dropped.z : TIP_Z - 1
        const x = dropped.x + (STAND.x - dropped.x) * smooth(0.05, 0.85, k)
        const e = smooth(0.8, 1, k)
        green.put(x, lane + (STAND.z - lane) * e, turned(-PI / 2, -PI, e), 0.09 * e, WALK, t)
        if (k >= 1) dropped = null
      } else green.put(STAND.x, STAND.z, PI + 0.25 * sin(t * 0.7), 0.09, STANDING, t)
    },
  }
}
