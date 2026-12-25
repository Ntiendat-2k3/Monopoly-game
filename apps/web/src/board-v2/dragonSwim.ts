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

/** Hồ giữa đảo (CN-37): từ đáy hồ chui lên, vòng quanh cốc xóc rồi vươn cao, ngửa đầu phun nước. */
export const LAKE_WIDE = 1.78
const FOUNTAIN = (() => {
  const start = PI * 0.1
  const loops = -0.62
  const points: Point[] = []
  // Chui thẳng từ dưới lên: đáy hồ che phần này.
  for (let y = -4; y < -0.5; y += 0.5) points.push({ x: LAKE_WIDE * cos(start), y, z: LAKE_WIDE * sin(start) })
  const end = start + loops * TAU
  for (let i = 0; i <= 60; i++) {
    const t = i / 60
    const a = start + t * loops * TAU
    points.push({ x: LAKE_WIDE * cos(a), y: mix(-0.5, 0.35, smooth(0, 0.3, t)) + 0.12 * sin(t * 14) * t, z: LAKE_WIDE * sin(a) })
  }
  // Cổ: rời vòng quanh cốc, vươn lên rồi ngửa ra.
  const [bx, bz] = [LAKE_WIDE * cos(end), LAKE_WIDE * sin(end)]
  const [tx, tz] = [sin(end), -cos(end)]
  for (let i = 1; i <= 40; i++) {
    const t = i / 40
    const out = 1.5 * sin(t * PI * 0.62)
    points.push({ x: bx + tx * out, y: 0.35 + 0.12 * sin(14) + 3.1 * smooth(0, 1.25, t) * (0.35 + 0.65 * t), z: bz + tz * out })
  }
  return track(points)
})()
const LAKE_SECONDS = { spray: 6.4, snatch: 4.4 }

/** Lặn sâu chừng này là nước che hết. */
const DEEP = 4.6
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
  /** Ở hồ được bao lâu, ở tất cả bao lâu, và có phun nước không. */
  let lake = 0
  let stay = 0
  let watering = false
  /** `rain`: nước phun rơi xuống cả đảo. */
  const state = { visible: false, jaw: 0.1, spray: 0, rain: 0, mode: 'away' as Mode }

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
      FOUNTAIN.at(climbed - s, out)
      const up = smooth(3, 0, s)
      out.x += 0.1 * sin(time * 1.3) * up
      out.y += 0.06 * sin(time * 2.1 + s) * up - DEEP * sunk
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
      if (mode === 'coil') climbed = min(COIL.length, climbed + dt * (0.8 + 6 * smooth(0, 5, COIL.length - climbed)))
      else if (mode === 'lake') {
        lake += dt
        climbed = mix(2.6, FOUNTAIN.length + 0.4, smooth(0, 2.2, lake) * (1 - smooth(stay - 2, stay, lake)))
        if (lake >= stay && !sinking) leave(14 + random() * 14)
      } else p += SPEED * (1 - 0.7 * rise()) * dt
      if (mode === 'away' && !sinking && (rest -= dt) <= 0) {
        mode = 'visit'
        sunk = 0
        p += 6 + random() * 20
        from = p
        to = p + STRETCH
      }
      if (mode === 'visit' && !sinking && p - LENGTH > to) leave(25 + random() * 20)
      const loud = roar > ROAR_SECONDS ? 0 : smooth(0.5, 1.2, roar) * (1 - smooth(3.4, 4.4, roar))
      const boast = mode === 'coil' ? 0.55 * smooth(0.85, 1, climbed / COIL.length) : 0
      const shout = mode === 'lake' ? smooth(1.4, 2, lake) * (1 - smooth(stay - 2.2, stay - 1.6, lake)) : 0
      state.jaw = 0.1 + 0.05 * sin(time * 1.3) + max(0.5 * max(loud, shout), boast)
      state.spray = mode === 'lake' ? (watering ? shout : 0) : roar > ROAR_SECONDS ? 0 : smooth(1.4, 2, roar) * (1 - smooth(4, 4.8, roar))
      // Nước lên tới đỉnh rồi mới rơi, và rơi thêm một lúc sau khi rồng ngậm miệng.
      state.rain = mode === 'lake' && watering ? smooth(1.9, 2.7, lake) * (1 - smooth(stay - 1.1, stay - 0.1, lake)) : 0
      state.visible = mode !== 'away' || sunk < 1
      state.mode = mode
    },
    /** Trồi lên gầm. Đang lượn ở chỗ khuất thì lặn rồi trồi lại ở chỗ nhìn thấy. */
    roar(portrait: boolean) {
      if (mode === 'coil' || mode === 'lake') return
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
      dip(() => leave(16 + random() * 10))
    },
    /** Trồi lên giữa hồ: `spray` phun nước cả đảo, `snatch` chỉ gầm. */
    fountain(kind: 'spray' | 'snatch') {
      if (mode === 'coil') return
      const begin = () => {
        mode = 'lake'
        lake = 0
        climbed = 2.6
        sunk = 0
        stay = LAKE_SECONDS[kind]
        watering = kind === 'spray'
        roar = Infinity
      }
      if (mode === 'away' && sunk === 1) begin()
      else dip(begin)
    },
    /** Quấn hải đăng. */
    coil() {
      const begin = () => {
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
