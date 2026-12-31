import type { GameSnapshot } from '@benden/protocol'
import { HOTEL_LEVEL } from '@benden/rules'
import { COLLECT_SECONDS, LAKE_SECONDS, leaveAt } from './lake'
import { SINK_SECONDS } from './sinking'
import { FEED_SECONDS, FLIGHT_SECONDS, HATCH_SECONDS, LIFT_SECONDS, PERCH_SECONDS, REAR_MS } from './skyShow'

/**
 * Chuyện lớn trong ván, để cảnh nền hưởng ứng (CN-32): xây khách sạn, có người cháy túi, tiền về ô, hết ván;
 * rồng giữa hồ phun nước tặng tiền (`spray`; `stay`: xong đứng lại đòi cống luôn), chui lên đứng đòi cống (`demand`), cả bàn góp
 * xong thì thu (`snatch`; `from`: tiền bay ra từ những ô nào) (CN-37, CN-38); bão vào bờ thì trời tối lại (`storm`, CN-38); rồng lao xuống dìm đảo (`sink`, CN-39).
 * `calm`: ván mới, thôi ăn mừng.
 * Đảo bay (CN-41): rồng kéo đảo lên trời (`lift`), trứng nở (`hatch`), rồng mẹ bay thưởng hay đòi cống rồi về nhìn cạnh `side` (`fly`), gầm
 * đòi cống (`rear`), rồng con ăn (`feed`) hay đậu lên nóc nhà (`perch`).
 */
export type Omen = { kind: 'roar'; /** Nổi giận: trời tối sầm (CN-39) */ angry?: true } | { kind: 'dive' } | { kind: 'pearl'; tile: number } | { kind: 'coil'; /** Nhân vật thắng */ winner: string } | { kind: 'spray'; stay?: true } | { kind: 'demand' } | { kind: 'snatch'; from?: readonly number[] } | { kind: 'storm' } | { kind: 'sink' } | { kind: 'calm' } | SkyOmen | TetOmen
export type SkyOmen = { kind: 'lift' } | { kind: 'hatch' } | { kind: 'fly'; gift: boolean; side: number; /** Tiền rơi xuống hay bay lên ở những ô nào */ tiles: readonly number[] } | { kind: 'rear' } | { kind: 'feed'; tiles: readonly number[] } | { kind: 'perch'; tile: number; first: boolean }
/** Map Tết (CN-42): xếp lại bàn trước đình (`feast`), sang ngày mới (`day`), bắc đèn, giao thừa, lân tới nhà ở ô `tile`, bao lì xì bay tới ô `tile`. */
export type TetOmen = { kind: 'feast' } | { kind: 'day'; round: number } | { kind: 'lanterns'; /** Người chơi đang đứng ở những ô nào: tiền bay đi hay rơi xuống ở đó */ tiles: readonly number[] } | { kind: 'new-year'; tiles: readonly number[] } | { kind: 'lion'; tile: number } | { kind: 'lucky'; /** Người được lì xì đang đứng ở ô nào */ tile: number }

/** Cảnh diễn trong bao lâu, mili giây. `demand`, `snatch` tính từ lúc rồng đứng hẳn giữa hồ, còn phải đợi thêm `lake.rising`. */
export const SHOW_MS: Record<Omen['kind'], number> = { roar: 5200, dive: 3600, pearl: 0, coil: 6400, spray: LAKE_SECONDS.spray * 1000, demand: 300, snatch: COLLECT_SECONDS * 1000, storm: 5200, sink: SINK_SECONDS * 1000, calm: 0, lift: LIFT_SECONDS * 1000, hatch: HATCH_SECONDS * 1000, fly: FLIGHT_SECONDS * 1000, rear: REAR_MS, feed: FEED_SECONDS * 1000, perch: PERCH_SECONDS.next * 1000, feast: 9000, day: 2600, lanterns: 6000, 'new-year': 8000, lion: 5000, lucky: 3000 }

/** Chuyện lớn nhất giữa hai trạng thái liền nhau; lỡ trạng thái thì thôi. */
export function omenOf(prev: GameSnapshot, next: GameSnapshot): Exclude<Omen, { kind: 'calm' } | SkyOmen | TetOmen> | null {
  if (next.stateVersion !== prev.stateVersion + 1) return null
  if (next.phase === 'ended' && prev.phase !== 'ended') return { kind: 'coil', winner: next.players[next.winner]?.character ?? '' }
  if (Object.entries(next.players).some(([id, p]) => p.bankrupt && prev.players[id]?.bankrupt === false)) return { kind: 'dive' }
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const fresh = new Set(next.log.filter((e) => e.seq > seen).map((e) => e.reason))
  if (fresh.has('spray')) return { kind: 'spray' }
  if (fresh.has('snatch') || fresh.has('tribute')) return { kind: 'snatch' }
  if (Object.entries(next.levels).some(([tile, level]) => level === HOTEL_LEVEL && (prev.levels[tile] ?? 0) < HOTEL_LEVEL)) return { kind: 'roar' }
  if (next.festival >= 0 && next.festival !== prev.festival) return { kind: 'pearl', tile: next.festival }
  if (fresh.has('salary')) return { kind: 'pearl', tile: 0 }
  return null
}

/** Phun nước xong thì rồng lao xuống, hay đứng lại đòi cống: chuyện sau bắt đầu lúc này. */
export const STAY_MS = leaveAt('spray') * 1000
/** Cảnh này còn phải đợi rồng lên tới nơi. */
export const awaitsRise = (omen: Omen) => omen.kind === 'demand' || omen.kind === 'snatch'

/** Rồng đang tải thì chuyện của nó chờ chừng này; lâu hơn nữa thì chỉ còn thẻ báo. */
export const COMING_MS = 8000

const SKY: ReadonlySet<Omen['kind']> = new Set<SkyOmen['kind']>(['lift', 'hatch', 'fly', 'rear', 'feed', 'perch'])
/** Cảnh của đảo bay: rồng dưới hồ không diễn. */
export const isSky = (omen: Omen): omen is SkyOmen => SKY.has(omen.kind)
const TET: ReadonlySet<Omen['kind']> = new Set<TetOmen['kind']>(['feast', 'day', 'lanterns', 'new-year', 'lion', 'lucky'])
/** Cảnh của map Tết: rồng không diễn. */
export const isTet = (omen: Omen): omen is TetOmen => TET.has(omen.kind)

type Listener = (omen: Omen) => boolean
/** Ai tới sau được hỏi trước: cảnh trên trời che cảnh dưới biển, việc nào nó không nhận thì chuyển xuống. */
let listeners: readonly Listener[] = []

/** Bộ hình nào có cảnh hưởng ứng thì nghe ở đây; bộ không nghe thì ván không gầm, không đổi góc nhìn, không chờ thêm. */
export const omens = {
  listen(fn: Listener): () => void {
    listeners = [fn, ...listeners]
    return () => {
      listeners = listeners.filter((x) => x !== fn)
    }
  },
  /** Bộ hình có rồng nhưng nó còn đang tải hay đang biên dịch: đợi một chút là diễn được. */
  coming: false,
  /** Cảnh trên trời còn đang tải: chỉ chuyện của đảo bay mới phải đợi (CN-41). */
  skyComing: false,
  /** Cảnh Tết còn đang tải (CN-42). */
  tetComing: false,
  /** Cảnh này đang chờ hình của nó tải xong. */
  awaited: (omen: Omen): boolean => (isTet(omen) ? omens.tetComing : omen.kind !== 'storm' && omen.kind !== 'pearl' && (omens.coming || (omens.skyComing && isSky(omen)))),
  /** Trả về có ai diễn hay không. */
  send: (omen: Omen): boolean => listeners.some((fn) => fn(omen)),
}
