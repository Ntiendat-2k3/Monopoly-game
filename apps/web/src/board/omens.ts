import type { GameSnapshot } from '@benden/protocol'
import { HOTEL_LEVEL } from '@benden/rules'
import { LAKE_SECONDS } from './lake'

/**
 * Chuyện lớn trong ván, để cảnh nền hưởng ứng (CN-32): xây khách sạn, có người cháy túi, tiền về ô, hết ván;
 * rồng giữa hồ phun nước tặng tiền (`spray`), thu cống hay quắp tiền (`snatch`) (CN-37); bão vào bờ thì trời tối lại (`storm`, CN-38).
 * `calm`: ván mới, thôi ăn mừng.
 */
export type Omen = { kind: 'roar' } | { kind: 'dive' } | { kind: 'pearl'; tile: number } | { kind: 'coil'; /** Nhân vật thắng */ winner: string } | { kind: 'spray' } | { kind: 'snatch' } | { kind: 'storm' } | { kind: 'calm' }

/** Cảnh diễn trong bao lâu, mili giây. */
export const SHOW_MS: Record<Omen['kind'], number> = { roar: 5200, dive: 3600, pearl: 0, coil: 6400, spray: LAKE_SECONDS.spray * 1000, snatch: LAKE_SECONDS.snatch * 1000, storm: 5200, calm: 0 }

/** Chuyện lớn nhất giữa hai trạng thái liền nhau; lỡ trạng thái thì thôi. */
export function omenOf(prev: GameSnapshot, next: GameSnapshot): Exclude<Omen, { kind: 'calm' }> | null {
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

type Listener = (omen: Omen) => boolean
let listener: Listener | null = null

/** Bộ hình nào có cảnh hưởng ứng thì nghe ở đây; bộ không nghe thì ván không gầm, không đổi góc nhìn, không chờ thêm. */
export const omens = {
  listen(fn: Listener): () => void {
    listener = fn
    return () => {
      if (listener === fn) listener = null
    }
  },
  /** Trả về có ai diễn hay không. */
  send: (omen: Omen): boolean => listener?.(omen) ?? false,
}
