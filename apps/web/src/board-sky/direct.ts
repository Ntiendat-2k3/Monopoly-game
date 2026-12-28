import { split } from '../board/layout'
import { COINS_AT, FLIGHT_SECONDS, LIFT_SECONDS, SPLIT_AT } from '../board/skyShow'
import { NO_GATE, TOWARD, broke, left, town, wipe } from '../board-v2/holy'
import { shared } from '../board-v2/shared'
import { WATER_Y } from '../board-v2/shore'
import { plan } from './flight'
import { glide } from './glide'
import { DRIFT } from './isle'
import { kid, stepKid } from './kid'
import { N, show, smooth } from './show'

/*
 * Màn diễn của đảo bay (CN-41): mỗi khung `advance` đi thêm một quãng rồi ghi `show` và các số của bộ hình. Giây thứ mấy có gì đều tính
 * thẳng từ `show.t`, nên nhảy tới cuối là ra đúng đảo đang bay.
 */

/** Cổng trời lại gần; lớp mây hạ xuống dưới bụng đảo. */
const GATE = [[6, -620], [8, -590], [12, -170], [14, -48], [16.4, 34], [18.4, 150]] as const
const CLOUD = [[7, 78], [8, 74], [10.4, 12], [12.4, -8], [30, -8]] as const
const RISE = [[7, 0], [8, 0.03], [10.4, 0.62], [12.4, 1], [30, 1]] as const
/** Đảo cách mặt biển bao xa lúc đã ở trên mây. */
const HIGH = 60
/** Rồng cũ lặn khuất rồi mới gỡ. */
export const DIVED = 2.4

/** Những nhịp chỉ xảy ra một lần: rung, chớp. */
const done = new Set<number>()
const once = (at: number, run: () => void) => {
  if (show.t < at || done.has(at)) return
  done.add(at)
  run()
}

export function reset() {
  Object.assign(show, { phase: 'yen', t: 0, pillars: 0, tight: 0, hero: 0, tow: 0, pull: 0, grace: 0, wings: 0, holy: 0, altar: 0, gate: NO_GATE, way: 0, mist: 0, quake: 0, flash: 0, pour: 0, cloud: 78, burst: -99, flight: '', fly: 0, anger: 0, vo: 0, fall: 0, alert: 0, fire: 0, up: 0 })
  Object.assign(kid, { cracks: 0, crack: 0, no: 0, born: false, shell: 0, feed: 0, perch: 0, adult: 0, home: -1 })
  show.rise.fill(0)
  settleScene()
}

export function lift() {
  reset()
  done.clear()
  show.phase = 'len'
}

/** Vào ván lúc đảo đã bay, hay giảm chuyển động: không diễn, tới thẳng cảnh cuối. */
export function jump() {
  reset()
  show.phase = 'len'
  show.t = LIFT_SECONDS
  for (let at = 0; at <= LIFT_SECONDS; at += 0.1) done.add(Math.round(at * 10) / 10)
  liftOff()
  show.phase = 'troi'
  show.quake = show.flash = 0
  settleScene()
}

/** Rồng mẹ rời ổ bay một vòng; xong thì hạ xuống, đầu nhìn về cạnh `side`; -1 là thôi chúc phúc, đầu quay về cạnh cũ. */
export function depart(gift: boolean, side: number, tiles: readonly number[]) {
  const kind = gift ? 'thuong' : 'phat'
  const next = side < 0 ? show.side : side
  plan(kind, show.side, next)
  Object.assign(show, { next, bless: side >= 0, flight: kind, fly: 0, since: 0, paid: false, tiles })
}

const go = (a: number, b: number) => smooth(a, b, show.t)

function liftOff() {
  const s = show
  const t = s.t
  s.quake = Math.max(s.quake, 0.3 * go(0, 2) * (1 - go(9, 12)))
  // Rồng phá mặt hồ, kéo căng xích.
  s.hero = t < 2.5 ? 0 : t < 6.3 ? Math.max(0.001, go(2.5, 5.4)) : t < 17.4 ? 1 + go(6.3, 10.6) : 2 + glide([[17.4, 0], [18.6, 0.05], [24.6, 0.84], [26.6, 1]], t)
  once(3, () => {
    s.burst = shared.uTime.value
    s.quake = 1
  })
  s.tow = t < 16.9 ? go(5, 6.4) : 1 + go(16.9, 17.9)
  once(6.8, () => (s.quake = 0.9))
  s.pull = go(6.3, 7.4) * (1 - go(15, 17.4))
  s.up = glide(RISE, t)
  // Mây hạ từ trên đầu xuống dưới bụng đảo; chui qua lớp mây thì mờ sương một nhịp.
  s.cloud = glide(CLOUD, t)
  s.mist = 0.85 * go(9.3, 10.5) * (1 - go(10.8, 12))
  // Cổng trời từ chân trời lớn dần rồi lướt qua: chỗ nào qua rồi thì hóa thánh quang.
  s.gate = t < 5 ? NO_GATE : glide(GATE, t)
  s.way = Math.max(0, s.gate + 620) * go(8, 9)
  once(15.2, () => (s.flash = 1))
  s.grace = smooth(-34, 4, s.gate)
  s.wings = go(15.4, 17.2)
  s.holy = go(13.8, 16.8)
  // Xích kéo vừa buông thì bốn góc nứt rời, nước vòng quanh vườn tràn ra khe mà đổ xuống.
  s.vo = go(SPLIT_AT, 20.4)
  s.fall = Math.min(1, Math.max(0, (t - 17.7) / 3.2))
  once(SPLIT_AT, () => {
    s.quake = 1
    s.flash = Math.max(s.flash, 0.45)
  })
  s.pour = go(7, 8.2) * (1 - go(15, 17))
  // Chín trụ dựng lên từ mây, chín rồng trườn lên rồi giăng xích.
  s.pillars = go(18.2, 21)
  once(18.2, () => (s.quake = 0.35))
  for (let i = 0; i < N; i++) {
    const a = 18.6 + ((i * 4) % N) * 0.16
    s.rise[i] = go(a, a + 3.9)
  }
  s.alert = 1 - go(24.4, 27.6)
  s.tight = Math.min(1, Math.max(0, (t - 21) / 3.2))
  s.altar = go(20.2, 22.8)
  once(26.4, () => (s.flash = 0.7))
  if (t < LIFT_SECONDS) return
  s.phase = 'troi'
  s.pour = 0
}

/** Ghi các số mà mặt biển, đất, ô, bốn góc đọc. */
function settleScene() {
  const t = show.t
  const up = show.phase !== 'yen'
  town.sea = show.holy < 1
  left.x = TOWARD.x * show.way
  left.z = TOWARD.z * show.way
  // Khuất dưới mây rồi thì bỏ hẳn: cây trên đảo nhỏ không còn đảo để đứng.
  left.y = town.sea ? -HIGH * show.up : -4000
  shared.uSea.value = WATER_Y + left.y
  shared.uWay.value.set(left.x, left.z)
  shared.uGone.value = up ? 17 * smooth(7.2, 11, t) : 0
  shared.uWhirlpool.value = up && town.sea ? smooth(7.2, 9, t) : 0
  wipe.x = up ? show.gate : NO_GATE
  wipe.y = smooth(-30, -14, show.gate) * (1 - smooth(10, 20, show.gate)) * 0.42
  broke.x = DRIFT * show.vo
  broke.y = -0.35 * Math.sin(show.vo * Math.PI) + 0.05 * show.vo * Math.sin(shared.uTime.value * 1.1)
  broke.z = 60 * show.vo * show.vo
  split.part = up ? show.vo : 1
}

function flight(dt: number) {
  const s = show
  s.since += dt
  const x = s.since / FLIGHT_SECONDS
  s.fly = glide([[0, 0], [0.12, 0.05], [0.8, 0.84], [1, 1]], Math.min(1, x))
  const gift = s.flight === 'thuong'
  s.anger = gift ? 0 : smooth(0, 0.12, x) * (1 - smooth(0.6, 0.85, x))
  if (!s.paid && s.since > COINS_AT) {
    s.paid = true
    if (!gift) Object.assign(s, { flash: 1, quake: 0.9 })
  }
  if (x < 1) return
  Object.assign(s, { side: s.next, fly: 1, flight: '', anger: 0, quake: Math.max(s.quake, 0.25) })
}

/** Có gì đang diễn không: khi đó cảnh phải chạy đều, kể cả mức hình thấp. */
export const acting = () => show.phase === 'len' || show.flight !== '' || kid.no > 0 || kid.feed > 0 || kid.perch > 0 || show.quake > 0.01 || show.flash > 0.01

export function advance(dt: number) {
  if (show.phase === 'yen') return
  show.quake = Math.max(0, show.quake - dt * 0.8)
  show.flash = Math.max(0, show.flash - dt * 0.7)
  if (show.flight) flight(dt)
  if (show.phase === 'troi') stepKid(dt)
  else {
    show.t += dt
    liftOff()
  }
  settleScene()
}
