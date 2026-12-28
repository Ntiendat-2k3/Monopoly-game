import { Vector3 } from 'three'
import { EGG_CRACKS, GROWN_ROUND, type Levels } from '@benden/rules'
import type { SkyNow } from '../board/acts'
import { tilePlacement, tokenPlacement } from '../board/layout'
import { placeBuildings } from '../board/placement'
import { BURST_AT, FEED_SECONDS, HATCH_SECONDS, PERCH_SECONDS } from '../board/skyShow'
import { NEST_TOP } from './flight'
import { show, smooth } from './show'

/* Trứng nứt, trứng nở, rồng con lớn dần (CN-41): ai đang ở đâu, tới nhịp nào. Ván đổi gì thì `keepUp` ghi, cảnh nào diễn thì `Director` gọi. */
const { sin, cos, max, min, PI } = Math
/** Quân đứng ở ô thứ mấy, tính cả ô góc đã trôi ra. */
export const stop = (tile: number) => {
  const p = tokenPlacement(tile)
  return new Vector3(p.x, 0, p.z)
}
export const kid = {
  /** Vết nứt đã có, và vết đang chạy tới đâu */
  cracks: 0,
  crack: 0,
  /** Giây thứ mấy của cảnh nở; 0 là không diễn */
  no: 0,
  born: false,
  /** Vỏ trứng vỡ được bao lâu */
  shell: 0,
  /** Giây thứ mấy của lượt ăn, của lượt đổi nhà; ăn tiền ở những ô nào */
  feed: 0,
  tiles: [] as readonly number[],
  perch: 0,
  first: true,
  /** Đang là rồng lớn tới đâu; góc bay quanh đảo */
  adult: 0,
  angle: 1.2,
  /** Ô đang đậu, ô sắp đậu */
  home: -1,
  next: -1,
  round: 21,
}
/** Một vụ nổ sáng: ở đâu, lúc nào, to cỡ nào. */
export const boom = { at: new Vector3(), age: 99, size: 1 }
const burst = (p: Vector3, size: number) => {
  boom.at.copy(p)
  boom.age = 0
  boom.size = size
}
/** 0 mới nở (khoảng vòng 30), 1 trưởng thành. */
export const age = () => smooth(30, GROWN_ROUND, kid.round)

/** Nóc nhà ở mỗi ô có nhà. */
const roofs = new Map<number, { at: Vector3; yaw: number }>()
export function roofsOf(levels: Levels) {
  roofs.clear()
  for (const b of placeBuildings(levels)) roofs.set(b.tile, { at: new Vector3(b.x, b.level === 5 ? 1.74 : 0.43, b.z), yaw: tilePlacement(b.tile).rotation })
}
export const roofOf = (tile: number) => (tile < 0 ? null : (roofs.get(tile) ?? null))

/** Rồng lớn: thân nối nhau trên vòng bay quanh đảo. */
export const ADULT = 0.56
export function adultPlace(s: number, out: Vector3, back?: Vector3) {
  const a = kid.angle - (s * ADULT) / 9.3
  const r = 9.3 + 0.7 * sin(a * 5)
  const w = smooth(0, 5, s)
  out.set(cos(a) * r, 5.2 + 0.9 * sin(a * 3) + 0.35 * w * sin(a * 11), sin(a) * r)
  back?.set(cos(a) * 0.25, 1, sin(a) * 0.25)
  return out
}
const nest = new Vector3(0, NEST_TOP + 0.75, 0)
/** Chỗ rồng con muốn tới ngay lúc này, và phải tới nhanh cỡ nào. */
export function wish(out: Vector3, time: number): number {
  const roof = roofOf(kid.home)
  if (kid.no > 0) {
    const t = kid.no - BURST_AT
    const a = PI / 2 - 0.4 + (t - 1.1) * 1.5
    const r = 2.4 * smooth(1.1, 2, t)
    if (t < 1.1) out.copy(nest).setY(nest.y + 0.5 * smooth(0, 0.8, t))
    else out.set(cos(a) * r, 3.2 + 0.4 * sin(t * 3), sin(a) * r)
    return 6
  }
  if (roof) {
    out.copy(roof.at)
    return 4.2
  }
  if (kid.perch > 0) {
    adultPlace(0, out)
    return kid.adult > 0.01 ? 12 : 2.6
  }
  const a = kid.angle
  out.set(cos(a) * 7.7, 2.7 + 0.45 * sin(time * 1.7), sin(a) * 7.7)
  return 3.2
}

/** Trứng nở. */
export const hatch = () => void (kid.no = 0.001)
export function eat(tiles: readonly number[]) {
  kid.tiles = tiles
  kid.feed = 0.001
}
/** Rồng con rời nhà cũ, hóa lớn bay một vòng rồi đậu xuống nhà `tile`. */
export function settle(tile: number, first: boolean) {
  Object.assign(kid, { next: tile, home: -1, first, perch: 0.001, born: true })
}
/** Vết nứt, trứng nở, chỗ đậu theo đúng ván. Cảnh nào đang diễn thì cảnh đó tự ghi lúc tới nhịp. */
export function keepUp(sky: SkyNow, round: number, jump: boolean) {
  kid.round = round
  if (sky.cracks > kid.cracks && !jump) show.quake = max(show.quake, 0.4)
  kid.cracks = sky.hatched ? EGG_CRACKS : sky.cracks
  if (jump) kid.crack = kid.cracks
  if (kid.no === 0) {
    if (sky.hatched && !kid.born) kid.shell = 99
    kid.born = Boolean(sky.hatched)
  }
  if (kid.perch === 0) kid.home = sky.home
  if (show.flight) return
  show.bless = sky.side >= 0
  if (show.bless) show.side = show.next = sky.side
}

const p = new Vector3()
export function stepKid(dt: number) {
  boom.age += dt
  kid.crack = min(kid.cracks, kid.crack + dt * 1.8)
  kid.angle += dt * (0.42 + 1.75 * smooth(0, 0.6, kid.feed) * (1 - smooth(3, 3.8, kid.feed)) + 0.35 * kid.adult)
  if (kid.born) kid.shell += dt
  if (kid.no > 0) {
    const t = (kid.no += dt)
    show.alert = smooth(0.7, 2.1, t) * (1 - smooth(6.1, 7.8, t))
    show.fire = smooth(2.35, 2.9, t) * (1 - smooth(4.15, 4.75, t))
    show.quake = max(show.quake, 0.12 + 0.4 * show.fire * (1 - smooth(4.4, 5.2, t)) + (t < BURST_AT ? 0.1 : -0.12))
    if (t > BURST_AT && !kid.born) {
      Object.assign(kid, { born: true, shell: 0 })
      show.flash = 1
      show.quake = 0.9
      burst(nest, 3.4)
    }
    if (t > HATCH_SECONDS) {
      kid.no = 0
      show.alert = show.fire = 0
      kid.angle = PI / 2 + 0.5
    }
  }
  if (kid.feed > 0 && (kid.feed += dt) > FEED_SECONDS) kid.feed = 0
  if (kid.perch > 0) {
    const was = kid.perch
    const t = (kid.perch += dt)
    const all = kid.first ? PERCH_SECONDS.first : PERCH_SECONDS.next
    const [grow, shrink] = [kid.first ? 1.5 : 0.4, all - 1.9]
    kid.adult = smooth(grow, grow + 0.6, t) * (1 - smooth(shrink - 0.4, shrink + 0.05, t))
    if (was <= grow && t > grow) {
      burst(adultPlace(0, p), 2.4)
      show.flash = max(show.flash, kid.first ? 0.9 : 0.35)
    }
    if (was <= shrink && t > shrink) {
      burst(adultPlace(0, p), 1.8)
      kid.home = kid.next
    }
    if (t > all) {
      kid.perch = 0
      kid.adult = 0
    }
  }
}
