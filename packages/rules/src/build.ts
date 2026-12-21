import { BOARD, BUILD_COST, HOTEL_LEVEL, MAX_HOUSES_PER_LOT, lotsIn } from './board'
import type { Owners } from './rent'

/** Mã ô (chuỗi) → cấp 1–5 (5 là khách sạn); thiếu khoá là cấp 0. */
export type Levels = Readonly<Record<string, number>>

/** Kho chung còn lại. */
export type Bank = { houses: number; hotels: number }

export type BuildReason =
  | 'not-a-lot'
  | 'not-owner'
  | 'need-district'
  | 'max-level'
  | 'uneven'
  | 'no-houses'
  | 'no-hotels'
  | 'not-enough-credits'
  | 'mortgaged'

export const levelOf = (levels: Levels, tileId: number) => levels[String(tileId)] ?? 0

/**
 * Xây một cấp ở lô `tileId` (BR-CN05-03): đủ khu, xây đều, tối đa cấp 5, đủ CR, kho còn.
 * Lên cấp 5 thì lấy 1 khách sạn và trả 4 nhà về kho. Trả cấp mới, phí và kho sau khi xây.
 */
export function checkBuild(
  tileId: number,
  builder: string,
  credits: number,
  owners: Owners,
  levels: Levels,
  bank: Bank,
  mortgaged: Readonly<Record<string, boolean>> = {},
): { ok: true; cost: number; level: number; bank: Bank } | { ok: false; reason: BuildReason } {
  const tile = BOARD[tileId]
  if (!tile || tile.kind !== 'lot') return { ok: false, reason: 'not-a-lot' }
  if (owners[String(tileId)] !== builder) return { ok: false, reason: 'not-owner' }
  const district = lotsIn(tile.district)
  if (!district.every((t) => owners[String(t.id)] === builder)) return { ok: false, reason: 'need-district' }
  // Khu có lô thế chấp không xây được (BR-09).
  if (district.some((t) => mortgaged[String(t.id)])) return { ok: false, reason: 'mortgaged' }
  const level = levelOf(levels, tileId)
  if (level >= HOTEL_LEVEL) return { ok: false, reason: 'max-level' }
  const lowest = Math.min(...district.map((t) => levelOf(levels, t.id)))
  if (level > lowest) return { ok: false, reason: 'uneven' }
  const toHotel = level === MAX_HOUSES_PER_LOT
  if (!toHotel && bank.houses < 1) return { ok: false, reason: 'no-houses' }
  if (toHotel && bank.hotels < 1) return { ok: false, reason: 'no-hotels' }
  const cost = BUILD_COST[tile.district]
  if (credits < cost) return { ok: false, reason: 'not-enough-credits' }
  const next = toHotel
    ? { houses: bank.houses + MAX_HOUSES_PER_LOT, hotels: bank.hotels - 1 }
    : { houses: bank.houses - 1, hotels: bank.hotels }
  return { ok: true, cost, level: level + 1, bank: next }
}
