import { GAP } from '../board/layout'
import { AIM, LIFT, RISE, STRIKE, SUNK, SINK_SECONDS, TILE_GAP, UP, flood } from '../board/sinking'
import { plantArm, skin } from './dragonSkin'
import type { Swim } from './dragonSwim'
import { flight } from './flight'
import { shared } from './shared'
import { smooth } from './shore'
import { island, murk } from './split'

/*
 * Đạo diễn cảnh rồng dìm đảo (CN-39): rồng ở đâu, đảo chìm tới đâu, nước xoáy, trời tối, sét. `Dragon` gọi mỗi khung; vẽ ở
 * `SinkScene.tsx`. Mốc giờ ở `board/sinking.ts`.
 */

const { sin, min, max, PI } = Math
/** Chìm sâu nhất. */
const DEEP = 8.5
const LONG_AGO = -99

export const sink = {
  on: false,
  t: 0,
  dark: 0,
  flash: 0,
  quake: 0,
  rain: 0,
  /** Đĩa xúc xắc chìm theo đảo tới đâu. */
  clear: 0,
  /** Rồng đâm xuống giữa đảo lúc nào, theo `shared.uTime`. */
  hit: LONG_AGO,
}
/** Nước toé lên lúc nào: rồng phóng lên, đảo khuất, rồi từng ô khe. */
export const splash = Array.from({ length: 10 }, () => LONG_AGO)
/** Ba tia sét đánh lúc nào. */
export const strikes = [LONG_AGO, LONG_AGO, LONG_AGO]

/** Vỡ bốn hay lành lại. Mỏm cát rồng gác tay dạt theo mảnh của nó. */
export function setApart(on: boolean) {
  island.y = shared.uApart.value = on ? 1 : 0
  plantArm()
  if (!on) return
  skin.uArmAt.value.x += GAP
  skin.uArmAt.value.z -= GAP
}

const done = new Set<string>()

export function startSink(swim: Swim) {
  done.clear()
  Object.assign(sink, { on: true, t: 0 })
  swim.dive()
}

/** Xong màn, hay bỏ giữa chừng: đảo đứng yên, trời sáng lại. */
export function stopSink(swim: Swim | null) {
  Object.assign(sink, { on: false, t: 0, dark: 0, flash: 0, quake: 0, rain: 0, clear: 0 })
  Object.assign(island, { x: 0, z: 0, w: 0 })
  Object.assign(flood, { deep: 0, tiltX: 0, tiltZ: 0, swirl: 0, tiles: Infinity })
  shared.uGone.value = shared.uCrack.value = shared.uWhirlpool.value = 0
  if (flight.on) {
    flight.on = false
    swim?.home(0.3)
  }
}

export function stepSink(dt: number, swim: Swim) {
  sink.t += dt
  const { t } = sink
  const now = shared.uTime.value
  const once = (name: string, at: number, run: () => void) => {
    if (t < at || done.has(name)) return
    done.add(name)
    run()
  }
  const strike = (i: number) => {
    strikes[i] = now
    sink.flash = 0.75
  }
  sink.quake = max(0, sink.quake - dt * 0.9)
  sink.flash = max(0, sink.flash - dt * 2.2)

  once('sét đầu', 1.2, () => strike(0))
  once('phóng', LIFT, () => flight.rise())
  once('phá nước', LIFT + 0.25, () => {
    splash[0] = now
    sink.quake = 0.8
  })
  once('sét lượn', AIM - 1.4, () => strike(1))
  once('nhắm', AIM, () => {
    flight.on = true
    flight.aim()
  })
  if (flight.on) {
    if (t < AIM) flight.fly(dt)
    else flight.drop(t - AIM, dt)
  }
  once('đâm', STRIKE, () => {
    sink.hit = now
    sink.flash = 1
    sink.quake = 1.7
    strikes[1] = now + 0.12
  })
  once('nấp', STRIKE + 0.5, () => swim.home(99))
  once('sét chìm', STRIKE + 2.3, () => strike(0))
  once('khuất', SUNK, () => (splash[1] = now))
  for (let i = 0; i < 8; i++) once(`ô ${i}`, UP + 0.1 + i * TILE_GAP, () => (splash[2 + i] = now))
  once('về', UP + 0.6, () => {
    flight.on = false
    swim.home(0.3)
  })

  const down = min(1, max(0, (t - STRIKE - 0.9) / (SUNK - STRIKE - 0.9)))
  const up = min(1, max(0, (t - RISE) / (UP - RISE)))
  // Nổi lên quá đà một chút rồi mới nằm yên.
  island.x = t < RISE ? DEEP * down ** 1.9 : DEEP * (1 - up) ** 2.1 - 0.16 * sin(PI * smooth(0.62, 1, up))
  const sway = t < SUNK ? sin(PI * min(1, down * 1.15)) : -0.7 * (1 - up) ** 1.5 * smooth(0, 0.1, up)
  island.z = 0.075 * sway
  island.w = -0.05 * sway

  sink.quake = max(sink.quake, 0.35 * smooth(STRIKE, STRIKE + 0.5, t) * (1 - smooth(SUNK - 1.5, SUNK, t)), 0.3 * smooth(RISE, RISE + 0.6, t) * (1 - smooth(UP - 1.2, UP, t)))
  sink.dark = 0.95 * smooth(0.3, 2, t) * (1 - smooth(RISE + 0.4, UP + 0.6, t))
  sink.rain = smooth(1.5, 4, t) * (1 - smooth(RISE - 1, RISE + 1.5, t))
  sink.clear = smooth(STRIKE - 0.1, STRIKE + 0.3, t) * (1 - smooth(UP - 0.6, UP + 0.4, t))
  shared.uCrack.value = smooth(STRIKE - 0.02, STRIKE + 0.8, t) * (1 - smooth(RISE - 1, RISE, t))
  // Đường bờ rút vào giữa: mặt biển phủ kín chỗ đảo vừa chìm.
  shared.uGone.value = 15 * smooth(0.03, 0.5, island.x)
  shared.uWhirlpool.value = smooth(0.6, 3, island.x)
  Object.assign(flood, { deep: max(0, island.x), tiltX: island.z, tiltZ: island.w, swirl: smooth(STRIKE + 2, RISE + 1.6, t), tiles: max(0, t - UP) })
  if (t >= SINK_SECONDS) stopSink(swim)
}

/** Màu nước sâu của khung này, cho phần đảo đang chìm. */
export function syncMurk() {
  const { r, g, b } = shared.uDeep.value
  Object.assign(murk, { x: r, y: g, z: b })
}
