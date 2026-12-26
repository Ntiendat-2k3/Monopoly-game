import { CLIMB, DISH, DIVE, EMERGE, PLUNGE, POSED, REIGN, SPLASH, SWIRL, type LakeShow } from '../board/lake'
import { WATER_Y, mix, rayTo, smooth } from './shore'

/*
 * Rồng ở đâu (CN-32): nằm yên quấn quanh đảo; có chuyện thì ngóc đầu gầm, lặn mất, chui lên giữa hồ, quấn hải đăng. Không vẽ gì ở đây.
 * Thân đo bằng `s`: 0 là gáy, tăng dần về đuôi; âm là phần đầu.
 */

const { sin, cos, max, min, exp, hypot, PI } = Math
const TAU = PI * 2

export const LENGTH = 40
/** Nằm quanh đảo thì cả con to gấp chừng này; lên hồ thì cỡ thường, vừa lòng hồ. */
export const SIZE = 1.75
/** Bán kính thân ở quãng `s`, cỡ thường. */
export const girth = (s: number) => {
  const t = s / LENGTH
  return mix(0.385, 0.5, smooth(0.02, 0.25, t)) * (1 - 0.93 * smooth(0.56, 1.02, t) ** 0.9)
}

export type Point = { x: number; y: number; z: number }

/** Đường gấp khúc đi theo độ dài. */
function track(points: readonly Point[]) {
  const far = [0]
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!]
    far.push(far[i - 1]! + hypot(a.x - b.x, a.y - b.y, a.z - b.z))
  }
  const last = points.length - 1
  return {
    length: far[last]!,
    /** Ra ngoài hai đầu thì đi thẳng tiếp. */
    at(d: number, out: Point) {
      let low = 0
      let high = last
      while (high - low > 1) {
        const middle = (low + high) >> 1
        if (far[middle]! <= d) low = middle
        else high = middle
      }
      const f = (d - far[low]!) / (far[high]! - far[low]!)
      const [a, b] = [points[low]!, points[high]!]
      out.x = mix(a.x, b.x, f)
      out.y = mix(a.y, b.y, f)
      out.z = mix(a.z, b.z, f)
    },
  }
}

const TURNS = 720
/** Vòng quanh đảo, uốn ra vào; phình ra ở cầu tàu và hai chiếc thuyền. */
const LAP = track(
  Array.from({ length: TURNS + 1 }, (_, i) => {
    const a = (i / TURNS) * TAU
    const r = rayTo(a, 2.5 + 0.35 * sin(a * 5 + 0.6) + 0.16 * sin(a * 8) + 0.95 * exp(-(((a - 1.95) / 0.3) ** 2)) + 0.45 * exp(-(((a - 1.2) / 0.25) ** 2)))
    return { x: cos(a) * r, y: 0, z: sin(a) * r }
  }),
)
export const LAP_LENGTH = LAP.length
/** Điểm trên vòng quanh đảo. */
export const lapAt = (p: number, out: Point) => LAP.at(((p % LAP_LENGTH) + LAP_LENGTH) % LAP_LENGTH, out)

/** Chỗ trên vòng ở góc `angle` nhìn từ tâm đảo. */
function lapAngle(angle: number): number {
  const at = { x: 0, y: 0, z: 0 }
  let best = 0
  let gap = Infinity
  for (let p = 0; p < LAP_LENGTH; p += 0.25) {
    lapAt(p, at)
    const d = 1 - cos(Math.atan2(at.z, at.x) - angle)
    if (d < gap) [best, gap] = [p, d]
  }
  return best
}
/** Gáy nằm ở đâu để thấy trọn cái đầu: điện thoại dọc là phía sau đảo, màn ngang là góc biển trống bên phải. */
const REST = { portrait: lapAngle(-PI * 0.47), landscape: lapAngle(-PI * 0.36) }

export const LIGHTHOUSE = { x: -7.1, z: -6.95, top: 2.2 }
/** Từ biển phía tây lao vào, quấn hải đăng hơn một vòng, chừa cho thấy tháp, rồi ngóc đầu cạnh ngọn đèn. */
const COIL = (() => {
  const start = PI * 1.25
  const loops = 1.17
  const points: Point[] = []
  const wide = 1.5
  for (let d = 16; d > 0; d -= 0.5) {
    points.push({
      x: LIGHTHOUSE.x + wide * cos(start) + d * sin(start),
      y: WATER_Y - 0.15 + 0.45 * sin(d * 0.9 + 1.2) * smooth(0, 3, d) + 0.35 * smooth(4, 0, d),
      z: LIGHTHOUSE.z + wide * sin(start) - d * cos(start),
    })
  }
  for (let i = 0; i <= 90; i++) {
    const t = i / 90
    const a = start + t * loops * TAU
    const r = mix(wide, 1, smooth(0, 1, t))
    points.push({ x: LIGHTHOUSE.x + r * cos(a), y: 0.05 + 1.75 * t, z: LIGHTHOUSE.z + r * sin(a) })
  }
  return track(points)
})()

/** Hướng rồng nhìn lúc ở giữa hồ: về phía người chơi, ở cả góc máy dọc lẫn ngang. */
export const FACING = { x: 0.27, z: 0.963 }
/** Mỗi quãng giữa hai điểm mốc chia chừng này đoạn. */
const EACH = 16
type Knot = readonly [number, number, number]
/** Đường cong mềm đi qua mọi điểm mốc (Catmull-Rom), xoay theo `FACING`. */
function curve(knots: readonly Knot[]): Point[] {
  const out: Point[] = []
  for (let i = 0; i + 1 < knots.length; i++) {
    const [a, b, c, d] = [knots[max(0, i - 1)]!, knots[i]!, knots[i + 1]!, knots[min(knots.length - 1, i + 2)]!]
    for (let j = 0; j < EACH; j++) {
      const t = j / EACH
      const on = (k: 0 | 1 | 2) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
      out.push({ x: on(0) * FACING.z + on(2) * FACING.x, y: on(1), z: on(2) * FACING.z - on(0) * FACING.x })
    }
  }
  return out
}
/**
 * Giữa hồ (CN-37): phóng từ đáy lên, cuộn một vòng, vươn cổ ra trước mà gầm; rồi tung mình lên cao, đổ xuống giữa vòng thân
 * của chính mình, xuống nước thì hơi chếch và uốn tiếp. Cả màn chỉ là đi hết con đường này, không đi lùi.
 */
const LOOP = (() => {
  const turns = 1.15
  const wide = 1.4
  const coil = Array.from({ length: 15 }, (_, i): Knot => {
    const t = i / 14
    const a = -PI / 2 - turns * TAU * (1 - t)
    return [wide * cos(a), 0.1 + 3 * t ** 0.9, wide * sin(a)]
  })
  const [x, , z] = coil[0]!
  const rise = [-9, -6, -3, -1.2].map((y): Knot => [x, y, z])
  const neck: Knot[] = [[0.95, 3.7, -1.15], [1, 4.5, -0.5], [0.45, 5, 0.4], [0, 4.95, 1.5]]
  const over: Knot[] = [[-0.8, 5.3, 2.5], [-2.2, 5.9, 2.3], [-3.1, 6.5, 0.9], [-2.6, 6.8, -0.5], [-1.2, 6.3, -0.9], [-0.15, 4.6, -0.55], [0.2, 2.5, -0.1], [0.1, 0, 0.2], [-0.4, -3, 0.3], [-1.6, -8, 0]]
  const before = [...rise, ...coil, ...neck]
  const points = curve([...before, ...over])
  const upTo = (knot: number) => track(points.slice(0, knot * EACH + 1)).length
  return { path: track(points), from: upTo(rise.length - 1), pose: upTo(before.length - 1), water: upTo(before.length + 7) }
})()
/** Gáy ở đâu trên đường: lúc bắt đầu phóng, lúc gầm, lúc cả đuôi đã xuống nước. */
const DEPART = LOOP.from - 1.5
const POSE = LOOP.pose - 1.3
/** Nửa sau của thân dồn ngắn lại lúc ở hồ: đỡ phải kéo cả con dài qua một vòng nhỏ, lao xuống mới có sức nặng. */
const squeeze = (s: number) => (s < 14 ? s : 14 + (s - 14) * 0.66)
const GONE = LOOP.water + squeeze(LENGTH) + 0.4
/** Lao xuống: lấy đà trên cao chừng này giây rồi rơi đều. */
const GATHER = 1.15
/** Đi được bao nhiêu phần đường sau `t` giây. */
const fallen = (t: number) => {
  const u = min(PLUNGE + 0.1, max(0, t))
  return (u < GATHER ? (u * u) / (2 * GATHER) : u - GATHER / 2) / (PLUNGE - GATHER / 2)
}
/** Chỗ rồng lao xuống nước. */
export const ENTRY = (() => {
  const at: Point = { x: 0, y: 0, z: 0 }
  LOOP.path.at(LOOP.water, at)
  return at
})()

/** Cả con lặn sâu chừng này là nước che hết. */
const DEEP = 6
/** Đang vươn cao giữa hồ hay trên hải đăng thì phải xuống nhiều hơn mới khuất. */
const TALL = 8
/** Vừa lặn vừa trườn tới chừng này. */
const GLIDE = 9
/** Đầu xuống trước, đuôi theo sau chậm hơn bao nhiêu phần. */
const LAG = 1.5
/** Trồi lên nằm lại mất bao lâu; việc gấp thì lặn nhanh hơn. */
const SURFACE = 2.6
const HURRY = 0.8
const ROAR_SECONDS = 6.6

/** Mốc chưa hẹn: xa tới mức không bao giờ tới, mà vẫn là số để tính tiếp được. */
const NEVER = 1e6

type Mode = 'rest' | 'coil' | 'lake'

/** Lưng nằm nhấp nhô trên mặt nước, không đoạn nào chìm hẳn. */
const height = (p: number) => WATER_Y - 0.2 + 0.42 * sin(p * 0.62 + 0.7 * sin(p * 0.21))

export type Swim = ReturnType<typeof createSwim>

export function createSwim(random: () => number = Math.random) {
  let mode: Mode = 'rest'
  let rest = REST.landscape
  /** Lặn tới đâu: 0 là đang nằm quanh đảo, 1 là khuất cả con. */
  let under = 1
  /** Đang lặn trong bao nhiêu giây; 0 là đang trồi lên hay nằm yên. */
  let diving = 0
  /** 1: vừa lặn vừa trườn tới; -1: từ phía sau trườn lên chỗ nằm. */
  let side = -1
  /** Còn ẩn bao lâu nữa mới trồi lên. */
  let hidden = 0.6
  /** Rời hồ hay hải đăng: chìm thẳng xuống, 1 là khuất. */
  let sunk = 0
  let sinking = false
  /** Việc phải làm khi đã khuất hẳn. */
  let next: (() => void) | null = null
  let roar = Infinity
  let climbed = 0
  let time = 0
  /** Màn giữa hồ diễn được bao lâu; vô cực là không diễn. */
  let lake = Infinity
  let show: LakeShow = 'spray'
  /** Lúc bắt đầu lao xuống; `NEVER` là còn đứng chờ cả bàn góp cống. */
  let leave = NEVER
  /** Gầm từ lúc nào tới lúc nào, phun nước từ lúc nào. */
  let call = { from: NEVER, to: NEVER, wet: NEVER }
  let raining = false
  /** Ngửa cổ tới đâu, để phun nước. */
  let rear = 0
  /**
   * `size`: cả con to gấp mấy. `stir`: thân khuấy nước mạnh tới đâu, nằm yên thì gần như không. `rain`: nước phun rơi xuống cả đảo.
   * `lake`: màn giữa hồ đang ở giây thứ mấy. `fall`: lao xuống được mấy giây, âm là chưa. `clear`: đĩa đã nhường chỗ tới đâu. `rage`: vảy và mắt rực lên tới đâu.
   */
  const state = { visible: false, size: SIZE, stir: 0, jaw: 0.1, spray: 0, rain: 0, mode: 'rest' as Mode, lake: Infinity, fall: -Infinity, clear: 0, rage: 0 }

  const rise = () => (roar > ROAR_SECONDS ? 0 : smooth(0, 1.1, roar) * (1 - smooth(4.6, ROAR_SECONDS, roar)))

  /** Về nằm quanh đảo, ẩn thêm `seconds` giây rồi mới trồi lên. */
  const home = (seconds: number) => {
    mode = 'rest'
    under = 1
    side = -1
    diving = 0
    hidden = seconds
    sunk = 0
    sinking = false
  }
  /** Khuất đi rồi làm `then`. */
  const vanish = (then: () => void, seconds = HURRY) => {
    if (mode === 'rest' && under === 1) return then()
    next = then
    if (mode === 'rest') diving = seconds
    else sinking = true
  }
  /** Bắt đầu màn giữa hồ từ lúc lặn; `stay` thì xong không lao xuống mà đứng chờ. */
  const begin = (kind: LakeShow, stay: boolean) => {
    show = kind
    lake = 0
    leave = stay ? NEVER : POSED + REIGN[kind]
    call = { from: EMERGE + 0.55, to: POSED + REIGN[kind], wet: kind === 'demand' ? NEVER : POSED + 0.1 }
    raining = kind === 'spray'
  }
  /** Còn đang ở hồ hay đang lặn để sang hồ, và chưa có ý xuống. */
  const holding = () => lake < Infinity && leave === NEVER && !sinking
  const vanished = () => {
    const then = next
    next = null
    diving = 0
    sinking = false
    then?.()
  }

  const at = { x: 0, y: 0, z: 0 }
  function place(s: number, out: Point) {
    if (mode === 'coil') {
      COIL.at(climbed - s, out)
      // Ngóc đầu ra khỏi vòng quấn.
      const up = smooth(1.6, -1.4, s) * smooth(0.7, 1, climbed / COIL.length)
      out.y += 0.95 * up + 0.05 * sin(time * 1.1 + s) - TALL * sunk
      return
    }
    if (mode === 'lake') {
      LOOP.path.at(climbed - squeeze(s), out)
      // Lúc đứng gầm: cổ đung đưa, đầu rung theo tiếng gầm; phun nước thì ngửa cổ lên trời.
      const pose = smooth(EMERGE + CLIMB * 0.7, POSED, lake) * (1 - smooth(leave - 0.15, leave + 0.45, lake))
      const up = pose * smooth(0, 1, (6 - s) / 6)
      const back = pose * rear * max(0, 3.6 - s) ** 2 * 0.085
      const loud = smooth(call.from, call.from + 0.7, lake) * (1 - smooth(call.to - 0.1, call.to + 0.3, lake))
      let sway = (0.22 * sin(time * 1.7) + 0.045 * loud * sin(time * 27)) * up
      let lift = 0.1 * sin(time * 2.3 + s) * up + back
      const t = lake - leave
      if (t > 0) {
        // Đầu đã xuống nước thì vòng thân trên cao mất đà, đổ thấp dần theo; thân lượn sóng, chót đuôi quật mạnh.
        const over = smooth(0, 1.6, out.y)
        out.y *= out.y > 0 ? 1 - 0.55 * smooth(SPLASH - 0.1, PLUNGE - 0.2, t) : 1
        const live = smooth(0.25, 1, t) * over
        const tail = smooth(0.7, 1, s / LENGTH) ** 2 * live
        sway += 0.26 * live * sin(s * 0.62 + time * 5) + 0.75 * tail * sin(s * 0.3 - time * 9)
        lift += 0.16 * live * cos(s * 0.62 + time * 5)
      }
      out.x += sway * FACING.z - back * FACING.x
      out.y += lift - TALL * sunk
      out.z -= sway * FACING.x + back * FACING.z
      return
    }
    const q = rest + side * GLIDE * under * under - s * SIZE
    lapAt(q, at)
    // Nằm yên, chỉ phập phồng thở; có chuyện thì ngóc cổ lên gầm.
    const raised = rise()
    const neck = 1 - smooth(0.6, 6, s)
    const breath = 0.05 * sin(time * 0.9 - s * 0.12)
    out.y = mix(height(q), WATER_Y + 1.05 + 1.5 * raised + 0.05 * sin(time * 0.7), neck) + breath + 0.6 * SIZE * (0.5 - max(0.05, girth(s))) * smooth(8, 20, s)
    // Lặn thì đầu xuống trước, trồi lên thì đầu lên trước, thân lần lượt theo.
    const turn = side > 0 ? s / LENGTH : 1 - s / LENGTH
    out.y -= DEEP * smooth(0, 1, min(1, max(0, under ** 1.6 * (1 + LAG) - LAG * min(1, max(0, turn)))))
    // Đầu ngả vào phía đảo.
    const far = hypot(at.x, at.z)
    const lean = 0.7 * neck * neck
    out.x = at.x - (at.x / far) * lean
    out.z = at.z - (at.z / far) * lean
  }

  return {
    state,
    place,
    /** Đang có việc: lặn, trồi, gầm, diễn ở hồ, bò lên hải đăng. Nằm yên hay quấn xong thì không. */
    awake: () => lake < Infinity || diving > 0 || sinking || mode === 'lake' || roar < ROAR_SECONDS || state.clear > 0 || (mode === 'rest' ? under > 0 : climbed < COIL.length),
    /** Màn dọc hay ngang: chỗ nằm khác nhau. */
    face(portrait: boolean) {
      rest = portrait ? REST.portrait : REST.landscape
    },
    /** Tới giờ `dt` giây sau. */
    step(dt: number) {
      time += dt
      roar += dt
      lake += dt
      const was = under
      if (sinking) {
        sunk = min(1, sunk + dt / 0.6)
        if (sunk === 1) vanished()
      } else if (mode !== 'rest') sunk = 0
      else if (diving > 0) {
        if (under === 0) side = 1
        under = min(1, under + dt / diving)
        if (under === 1) {
          side = -1
          vanished()
        }
      } else if (lake === Infinity && (hidden -= dt) <= 0) under = max(0, under - dt / SURFACE)
      // Lặn xong, nước hồ đã xoáy lên thì mới sang hồ.
      if (lake < Infinity && lake >= EMERGE && mode === 'rest') {
        mode = 'lake'
        sunk = 0
        diving = 0
        next = null
      }
      // Đang lặn để diễn lại hay để trả hồ thì việc đó lo phần kết.
      if (lake < Infinity && !sinking && lake >= leave + PLUNGE) {
        lake = Infinity
        // Máy lùi ra cho thấy cả đảo rồi mới trồi lên nằm lại.
        home(DISH + 0.7)
      }
      const taken = lake < Infinity && lake >= SWIRL && !(mode === 'lake' && sinking)
      state.clear = min(1, max(0, state.clear + (taken ? dt : -dt) / DISH))
      if (mode === 'coil') climbed = min(COIL.length, climbed + dt * (0.8 + 6 * smooth(0, 5, COIL.length - climbed)))
      else if (mode === 'lake') {
        // Bung lên thật nhanh rồi chậm dần; đứng gầm vẫn trườn tới một chút; lấy đà rồi lao xuống.
        const burst = 1 - (1 - min(1, max(0, (lake - EMERGE) / CLIMB))) ** 2.6
        climbed = mix(DEPART, POSE, burst) + 0.45 * (1 - exp(-0.5 * max(0, min(lake, leave) - POSED))) + (GONE - POSE) * fallen(lake - leave)
      }
      const loud = roar > ROAR_SECONDS ? 0 : smooth(0.5, 1.2, roar) * (1 - smooth(3.4, 4.4, roar))
      const boast = mode === 'coil' ? 0.55 * smooth(0.85, 1, climbed / COIL.length) : 0
      const inLake = mode === 'lake' && !sinking
      const shout = inLake ? smooth(call.from, call.from + 0.7, lake) * (1 - smooth(call.to - 0.1, call.to + 0.3, lake)) : 0
      rear = inLake ? smooth(call.wet, call.wet + 0.5, lake) * (1 - smooth(call.to, call.to + 0.7, lake)) : 0
      state.jaw = 0.1 + 0.02 * sin(time * 0.9) + max(0.5 * loud, 0.62 * shout, boast)
      state.rage = inLake ? smooth(EMERGE, EMERGE + 0.3, lake) * (1 - 0.6 * smooth(leave, leave + 1, lake)) : 0.6 * loud
      state.spray = mode === 'lake' ? rear * (1 - smooth(call.to - 0.25, call.to + 0.1, lake)) : roar > ROAR_SECONDS ? 0 : smooth(1.4, 2, roar) * (1 - smooth(4, 4.8, roar))
      // Nước lên tới đỉnh rồi mới rơi, và rơi thêm một lúc sau khi rồng ngậm miệng. Đòi cống thì không có tiền rơi xuống.
      state.rain = inLake && raining ? smooth(POSED + 0.6, POSED + 1.3, lake) * (1 - smooth(POSED + REIGN.spray + 1, POSED + REIGN.spray + 2, lake)) : 0
      const wanted = mode === 'rest' && under === was ? 0 : 1
      state.stir += (wanted - state.stir) * min(1, dt * 3)
      state.size = mode === 'rest' ? SIZE : 1
      state.lake = lake
      state.fall = lake < Infinity && leave < NEVER ? lake - leave : -Infinity
      state.visible = mode !== 'rest' || under < 1
      state.mode = mode
    },
    /** Ngóc đầu lên gầm ngay chỗ đang nằm; đang ẩn thì trồi lên. */
    roar() {
      if (mode !== 'rest' || lake < Infinity) return
      diving = 0
      next = null
      hidden = 0
      roar = 0
    },
    /** Lặn mất, một lúc sau mới lên nằm lại. */
    dive() {
      // Đang đứng đòi cống thì ai cháy túi cũng mặc.
      if (mode === 'coil' || holding()) return
      roar = Infinity
      if (mode === 'rest') lake = Infinity
      vanish(() => {
        lake = Infinity
        home(7 + random() * 3)
      }, DIVE)
    },
    /**
     * Lặn xuống, đảo rung, rồi chui lên giữa hồ mà gầm: `spray` là phun nước tặng tiền, `demand` là đứng đó đòi cống,
     * `snatch` là thu tiền. Đang đứng chờ sẵn thì làm luôn tại chỗ. Trả về còn mấy giây nữa mới đứng hẳn giữa hồ.
     */
    fountain(kind: LakeShow, stay = kind === 'demand'): number {
      if (mode === 'coil') return 0
      roar = Infinity
      if (holding()) {
        const from = max(lake, POSED)
        if (kind !== show || kind === 'snatch') {
          show = kind
          call = { from, to: from + REIGN[kind], wet: kind === 'demand' ? NEVER : from + 0.1 }
          if (!stay) leave = from + REIGN[kind]
        }
        return from - lake
      }
      if (mode === 'lake')
        vanish(() => {
          home(0)
          begin(kind, stay)
        })
      else {
        begin(kind, stay)
        vanish(() => {}, DIVE)
      }
      return POSED
    },
    /** Có người xóc giữa chừng: trả hồ cho cái đĩa ngay, về nằm quanh đảo. */
    yield() {
      if (lake === Infinity) return
      if (mode !== 'lake') {
        lake = Infinity
        diving = 0
        next = null
      } else if (!sinking)
        vanish(() => {
          lake = Infinity
          home(0)
        })
    },
    /** Quấn hải đăng. */
    coil() {
      if (mode !== 'lake') lake = Infinity
      vanish(() => {
        lake = Infinity
        mode = 'coil'
        sunk = 0
        climbed = 7
        roar = Infinity
      })
    },
    /** Thôi ăn mừng; đang đứng đòi cống mà chuyện đó đã xong rồi thì lao xuống. */
    calm() {
      if (mode === 'coil') vanish(() => home(1))
      else if (holding()) leave = max(lake, POSED)
    },
  }
}
