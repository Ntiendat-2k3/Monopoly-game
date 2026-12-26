import { CLIMB, DISH, EMERGE, LAKE_SECONDS, PLUNGE, leaveAt, type LakeShow } from '../board/lake'
import { WATER_Y, mix, rayTo, smooth } from './shore'

/*
 * Rồng bơi thế nào (CN-32): đường quanh đảo, lúc ẩn lúc hiện, trồi lên gầm, lặn mất, quấn hải đăng. Không vẽ gì ở đây.
 * Thân đo bằng `s`: 0 là gáy, tăng dần về đuôi; âm là phần đầu.
 */

const { sin, cos, max, min, exp, hypot, PI } = Math
const TAU = PI * 2

export const LENGTH = 33
/** Bán kính thân ở quãng `s`. */
export const girth = (s: number) => {
  const t = s / LENGTH
  return mix(0.385, 0.5, smooth(0.02, 0.3, t)) * (1 - 0.93 * smooth(0.38, 1.02, t) ** 0.9)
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
/** Vòng quanh đảo, lượn ra vào; phình ra ở cầu tàu. */
const LAP = track(
  Array.from({ length: TURNS + 1 }, (_, i) => {
    const a = (i / TURNS) * TAU
    const pier = ((a - 1.98 + PI) % TAU) - PI
    const r = rayTo(a, 2.75 + 0.5 * sin(a * 5 + 0.6) + 0.25 * sin(a * 8) + 0.9 * exp(-((pier / 0.26) ** 2)))
    return { x: cos(a) * r, y: 0, z: sin(a) * r }
  }),
)
export const LAP_LENGTH = LAP.length
/** Điểm trên vòng bơi. */
export const lapAt = (p: number, out: Point) => LAP.at(((p % LAP_LENGTH) + LAP_LENGTH) % LAP_LENGTH, out)

/** Chỗ trên vòng bơi ở góc `angle` nhìn từ tâm đảo. */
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
/** Chỗ trồi lên khi có chuyện: điện thoại dọc là phía sau đảo, không bị bảng che; màn ngang là góc biển trống bên phải. */
const STAGE = { portrait: lapAngle(-PI / 2), landscape: lapAngle(-PI * 0.37) }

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
 * Giữa hồ (CN-37): phóng từ đáy lên, cuộn một vòng, vươn cổ ra trước mà gầm; rồi lộn một vòng trên cao và lao thẳng xuống
 * giữa vòng thân của chính mình. Cả màn chỉ là đi hết con đường này, không đi lùi.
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
  const over: Knot[] = [[-0.9, 5.2, 2.7], [-2.6, 5.7, 2.4], [-3.3, 6.2, 0.5], [-2.3, 6.5, -1], [-0.7, 5.9, -0.8], [0, 4.3, -0.1], [0, 2.4, 0], [0, 0, 0], [0, -3, 0], [0, -8, 0]]
  const before = [...rise, ...coil, ...neck]
  const points = curve([...before, ...over])
  const upTo = (knot: number) => track(points.slice(0, knot * EACH + 1)).length
  return { path: track(points), from: upTo(rise.length - 1), pose: upTo(before.length - 1), water: upTo(before.length + 7) }
})()
/** Gáy ở đâu trên đường: lúc bắt đầu phóng, lúc gầm, lúc cả đuôi đã xuống nước. */
const DEPART = LOOP.from - 1.5
const POSE = LOOP.pose - 1.3
const GONE = LOOP.water + LENGTH * 0.85

/** Lặn sâu chừng này là nước che hết. */
const DEEP = 4.6
/** Đang vươn cao giữa hồ thì phải xuống nhiều hơn mới khuất. */
const TALL = 8
const SPEED = 1.35
/** Mỗi lượt lượn đi chừng này. */
const STRETCH = 46
const ROAR_SECONDS = 6.6

type Mode = 'away' | 'visit' | 'coil' | 'lake'

/** Chỗ sâu, chỗ nông xen nhau dọc đường. */
const plunge = (p: number) => smooth(0.62, 0.95, 0.5 + 0.5 * sin(p * 0.118 + 1.9 + 0.8 * sin(p * 0.05)))
const ripple = (p: number) => sin(p * 0.86 + 0.7 * sin(p * 0.21))
const height = (p: number) => {
  const deep = plunge(p)
  return WATER_Y - 0.42 + mix(0.86, 0.45, deep) * ripple(p) - 1.25 * deep
}

export type Swim = ReturnType<typeof createSwim>

export function createSwim(random: () => number = Math.random) {
  let mode: Mode = 'away'
  /** Còn nghỉ bao lâu nữa mới lượn. */
  let rest = 5
  /** Gáy đang ở đâu trên vòng bơi, đoạn nào của vòng thì nổi. */
  let p = lapAngle(random() * TAU)
  let from = p
  let to = p
  /** Cả con chìm xuống: 0 là bình thường, 1 là mất hút. */
  let sunk = 1
  let sinking = false
  /** Việc phải làm khi đã chìm hẳn. */
  let next: (() => void) | null = null
  let roar = Infinity
  let climbed = 0
  let time = 0
  /** Màn giữa hồ diễn được bao lâu; vô cực là không diễn. */
  let lake = Infinity
  let show: LakeShow = 'spray'
  /** Ngửa cổ tới đâu, để phun nước. */
  let rear = 0
  /**
   * `rain`: nước phun rơi xuống cả đảo. `lake`: màn giữa hồ đang ở giây thứ mấy. `clear`: đĩa đã nhường chỗ tới đâu.
   * `rage`: vảy và mắt rực lên tới đâu.
   */
  const state = { visible: false, jaw: 0.1, spray: 0, rain: 0, mode: 'away' as Mode, lake: Infinity, show: 'spray' as LakeShow, clear: 0, rage: 0 }

  const shown = (q: number) => smooth(from, from + 5, q) * (1 - smooth(to - 5, to, q))
  const rise = () => (roar > ROAR_SECONDS ? 0 : smooth(0, 1.1, roar) * (1 - smooth(4.6, ROAR_SECONDS, roar)))

  const dip = (then: (() => void) | null) => {
    next = then
    sinking = true
  }
  const leave = (seconds: number) => {
    mode = 'away'
    sunk = 1
    rest = seconds
  }

  /** Xong màn giữa hồ, về lại biển. */
  const rejoin = () => {
    lake = Infinity
    leave(14 + random() * 14)
  }

  const at = { x: 0, y: 0, z: 0 }
  function place(s: number, out: Point) {
    if (mode === 'coil') {
      COIL.at(climbed - s, out)
      // Ngóc đầu ra khỏi vòng quấn.
      const up = smooth(1.6, -1.4, s) * smooth(0.7, 1, climbed / COIL.length)
      out.y += 0.95 * up + 0.05 * sin(time * 1.1 + s) - DEEP * sunk
      return
    }
    if (mode === 'lake') {
      LOOP.path.at(climbed - s, out)
      // Lúc đứng gầm: cổ đung đưa, đầu rung theo tiếng gầm; phun nước thì ngửa cổ lên trời.
      const off = leaveAt(show)
      const pose = smooth(EMERGE + CLIMB * 0.7, EMERGE + CLIMB, lake) * (1 - smooth(off - 0.15, off + 0.35, lake))
      const up = pose * smooth(0, 1, (6 - s) / 6)
      const back = pose * rear * max(0, 3.6 - s) ** 2 * 0.085
      const sway = (0.22 * sin(time * 1.7) + 0.04 * sin(time * 27)) * up
      out.x += sway * FACING.z - back * FACING.x
      out.y += 0.1 * sin(time * 2.3 + s) * up + back - TALL * sunk
      out.z -= sway * FACING.x + back * FACING.z
      return
    }
    const q = p - s
    const raised = rise()
    lapAt(q, at)
    let y = mix(height(q), max(height(q), WATER_Y - 0.55 + 0.75 * ripple(q)), raised)
    // Cổ ngóc lên khỏi mặt nước, trừ lúc lặn sâu.
    const low = plunge(p) * (1 - raised)
    const neck = 1 - smooth(0.4, 6.5, s)
    y = mix(y, mix(max(height(p), WATER_Y - 0.1), height(p), low) + mix(1.75, 0, low) + 0.75 * raised + 0.12 * sin(time * 0.9), neck)
    const sway = 0.16 * sin(s * 0.9 - time * 1.6) * smooth(2, 6, s) + neck * 0.35 * sin(time * 0.5)
    const far = hypot(at.x, at.z)
    out.x = at.x + (at.x / far) * sway
    out.y = y - DEEP * max(sunk, 1 - shown(q))
    out.z = at.z + (at.z / far) * sway
  }

  return {
    state,
    place,
    /** Tới giờ `dt` giây sau. */
    step(dt: number) {
      time += dt
      if (sinking) {
        sunk = min(1, sunk + dt / 0.6)
        if (sunk === 1) {
          sinking = false
          next?.()
          next = null
        }
      } else if (mode !== 'away') sunk = max(0, sunk - dt / 0.9)
      roar += dt
      lake += dt
      // Đang lượn ngoài biển thì lặn trong lúc nước hồ xoáy lên, rồi mới sang hồ.
      if (lake < Infinity && lake >= EMERGE && mode !== 'lake') {
        mode = 'lake'
        sunk = 0
        sinking = false
      }
      // Đang lặn để diễn lại hay để trả hồ thì việc đó lo phần kết.
      if (lake < Infinity && !sinking && lake >= LAKE_SECONDS[show] - DISH) rejoin()
      state.clear = min(1, max(0, state.clear + (lake < Infinity && !(mode === 'lake' && sinking) ? dt : -dt) / DISH))
      if (mode === 'coil') climbed = min(COIL.length, climbed + dt * (0.8 + 6 * smooth(0, 5, COIL.length - climbed)))
      else if (mode === 'lake') {
        // Bung lên thật nhanh rồi chậm dần; đứng gầm vẫn trườn tới một chút; lấy đà rồi lao xuống.
        const off = leaveAt(show)
        const burst = 1 - (1 - min(1, max(0, (lake - EMERGE) / CLIMB))) ** 2.6
        climbed = mix(DEPART, POSE, burst) + 0.22 * max(0, min(lake, off) - EMERGE - CLIMB) + (GONE - POSE) * min(1.1, max(0, (lake - off) / PLUNGE)) ** 1.7
      } else p += SPEED * (1 - 0.7 * rise()) * dt
      if (mode === 'away' && lake === Infinity && !sinking && (rest -= dt) <= 0) {
        mode = 'visit'
        sunk = 0
        p += 6 + random() * 20
        from = p
        to = p + STRETCH
      }
      if (mode === 'visit' && lake === Infinity && !sinking && p - LENGTH > to) leave(25 + random() * 20)
      const loud = roar > ROAR_SECONDS ? 0 : smooth(0.5, 1.2, roar) * (1 - smooth(3.4, 4.4, roar))
      const boast = mode === 'coil' ? 0.55 * smooth(0.85, 1, climbed / COIL.length) : 0
      const [posed, off] = [EMERGE + CLIMB, leaveAt(show)]
      const inLake = mode === 'lake' && !sinking
      const watering = inLake && show === 'spray'
      const shout = inLake ? smooth(EMERGE + 0.55, posed, lake) * (1 - smooth(off - 0.1, off + 0.3, lake)) : 0
      rear = watering ? smooth(posed + 0.1, posed + 0.6, lake) : 0
      state.jaw = 0.1 + 0.05 * sin(time * 1.3) + max(0.5 * loud, 0.62 * shout, boast)
      state.rage = inLake ? smooth(EMERGE, EMERGE + 0.3, lake) * (1 - 0.6 * smooth(off, off + 1, lake)) : 0
      state.spray = mode === 'lake' ? rear * (1 - smooth(off - 0.25, off + 0.1, lake)) : roar > ROAR_SECONDS ? 0 : smooth(1.4, 2, roar) * (1 - smooth(4, 4.8, roar))
      // Nước lên tới đỉnh rồi mới rơi, và rơi thêm một lúc sau khi rồng ngậm miệng.
      state.rain = watering ? smooth(posed + 0.6, posed + 1.3, lake) * (1 - smooth(off + 1, off + 2, lake)) : 0
      state.lake = lake
      state.show = show
      state.visible = mode !== 'away' || sunk < 1
      state.mode = mode
    },
    /** Trồi lên gầm. Đang lượn ở chỗ khuất thì lặn rồi trồi lại ở chỗ nhìn thấy. */
    roar(portrait: boolean) {
      if (mode === 'coil' || lake < Infinity) return
      const stage = portrait ? STAGE.portrait : STAGE.landscape
      const ahead = ((p - stage + LAP_LENGTH * 1.5) % LAP_LENGTH) - LAP_LENGTH / 2
      if (mode === 'visit' && !sinking && Math.abs(ahead) < 4 && shown(p) > 0.9) {
        roar = 0
        to = max(to, p + 12)
        return
      }
      const appear = () => {
        mode = 'visit'
        p = stage
        from = p - 5
        to = p + STRETCH * 0.7
        roar = 0
      }
      if (mode === 'away' && sunk === 1) appear()
      else dip(appear)
    },
    /** Lặn mất, một lúc lâu mới lên lại. */
    dive() {
      if (mode === 'coil') return
      roar = Infinity
      if (mode !== 'lake') lake = Infinity
      dip(() => {
        lake = Infinity
        leave(16 + random() * 10)
      })
    },
    /** Trồi lên giữa hồ: `spray` phun nước cả đảo, `snatch` chỉ gầm. */
    fountain(kind: LakeShow) {
      if (mode === 'coil') return
      roar = Infinity
      const begin = () => {
        show = kind
        lake = 0
      }
      if (mode === 'lake')
        dip(() => {
          leave(0)
          begin()
        })
      else {
        begin()
        if (mode === 'visit') dip(null)
      }
    },
    /** Có người xóc giữa chừng: trả hồ cho cái đĩa ngay. */
    yield() {
      if (mode !== 'lake') lake = Infinity
      else if (!sinking) dip(rejoin)
    },
    /** Quấn hải đăng. */
    coil() {
      if (mode !== 'lake') lake = Infinity
      const begin = () => {
        lake = Infinity
        mode = 'coil'
        climbed = 7
        roar = Infinity
      }
      if (sunk === 1) begin()
      else dip(begin)
    },
    calm() {
      if (mode === 'coil') dip(() => leave(8))
    },
  }
}
