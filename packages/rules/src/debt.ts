import { BOARD, BUILD_COST, HOTEL_LEVEL, MAX_HOUSES_PER_LOT, lotsIn, priceOf } from './board'
import { levelOf, type Bank, type Levels } from './build'
import type { Owners } from './rent'

/** Mã ô (chuỗi) → đang thế chấp; thiếu khoá là chưa thế chấp. */
export type Mortgaged = Readonly<Record<string, boolean>>

/** Chuộc bằng giá thế chấp cộng 10%, làm tròn lên (BR-CN08-01). */
export const MORTGAGE_INTEREST = 0.1

/** Giá thế chấp: nửa giá mua (BR-CN08-01, Q-01); 0 với ô không mua được. */
export function mortgageValue(tileId: number): number {
  return Math.floor((priceOf(tileId) ?? 0) / 2)
}

export function redeemCost(tileId: number): number {
  return Math.ceil((mortgageValue(tileId) * (100 + MORTGAGE_INTEREST * 100)) / 100)
}

/** Nửa phí xây của khu cho mỗi cấp bỏ đi (BR-CN08-02). */
function halfBuildCost(tileId: number): number {
  const tile = BOARD[tileId]
  return tile?.kind === 'lot' ? BUILD_COST[tile.district] / 2 : 0
}

/** Thế chấp: lô hay phà của mình, chưa thế chấp, cả khu không còn công trình (BR-CN08-03). */
export function checkMortgage(
  tileId: number,
  player: string,
  owners: Owners,
  levels: Levels,
  mortgaged: Mortgaged,
): { ok: true; value: number } | { ok: false; reason: 'not-a-lot' | 'not-owner' | 'already-mortgaged' | 'has-buildings' } {
  const tile = BOARD[tileId]
  if (!tile || priceOf(tileId) === null) return { ok: false, reason: 'not-a-lot' }
  if (owners[String(tileId)] !== player) return { ok: false, reason: 'not-owner' }
  if (mortgaged[String(tileId)]) return { ok: false, reason: 'already-mortgaged' }
  if (tile.kind === 'lot' && lotsIn(tile.district).some((t) => levelOf(levels, t.id) > 0)) {
    return { ok: false, reason: 'has-buildings' }
  }
  return { ok: true, value: mortgageValue(tileId) }
}

/** Chuộc: lô hay phà của mình đang thế chấp, đủ CR trả giá chuộc (BR-CN08-01). */
export function checkUnmortgage(
  tileId: number,
  player: string,
  credits: number,
  owners: Owners,
  mortgaged: Mortgaged,
): { ok: true; cost: number } | { ok: false; reason: 'not-a-lot' | 'not-owner' | 'not-mortgaged' | 'not-enough-credits' } {
  if (priceOf(tileId) === null) return { ok: false, reason: 'not-a-lot' }
  if (owners[String(tileId)] !== player) return { ok: false, reason: 'not-owner' }
  if (!mortgaged[String(tileId)]) return { ok: false, reason: 'not-mortgaged' }
  const cost = redeemCost(tileId)
  if (credits < cost) return { ok: false, reason: 'not-enough-credits' }
  return { ok: true, cost }
}

/**
 * Bán một cấp công trình, đều theo khu (BR-CN08-02). Bán khách sạn: về cấp 4, lấy 4 nhà từ kho;
 * kho thiếu 4 nhà thì lô về cấp 0, nhận nửa phí 5 cấp, bỏ qua luật bán đều cho lần đó.
 */
export function checkSell(
  tileId: number,
  player: string,
  owners: Owners,
  levels: Levels,
  bank: Bank,
): { ok: true; refund: number; level: number; bank: Bank } | { ok: false; reason: 'not-a-lot' | 'not-owner' | 'no-building' | 'uneven' } {
  const tile = BOARD[tileId]
  if (!tile || tile.kind !== 'lot') return { ok: false, reason: 'not-a-lot' }
  if (owners[String(tileId)] !== player) return { ok: false, reason: 'not-owner' }
  const level = levelOf(levels, tileId)
  if (level === 0) return { ok: false, reason: 'no-building' }
  const half = halfBuildCost(tileId)
  if (level === HOTEL_LEVEL && bank.houses < MAX_HOUSES_PER_LOT) {
    return { ok: true, refund: half * HOTEL_LEVEL, level: 0, bank: { houses: bank.houses, hotels: bank.hotels + 1 } }
  }
  const highest = Math.max(...lotsIn(tile.district).map((t) => levelOf(levels, t.id)))
  if (level < highest) return { ok: false, reason: 'uneven' }
  const next =
    level === HOTEL_LEVEL
      ? { houses: bank.houses - MAX_HOUSES_PER_LOT, hotels: bank.hotels + 1 }
      : { houses: bank.houses + 1, hotels: bank.hotels }
  return { ok: true, refund: half, level: level - 1, bank: next }
}

/** CR + nửa phí mọi cấp công trình + giá thế chấp các lô, phà chưa thế chấp (BR-CN08-05). */
export function liquidationValue(player: string, credits: number, owners: Owners, levels: Levels, mortgaged: Mortgaged): number {
  let total = credits
  for (const [key, owner] of Object.entries(owners)) {
    if (owner !== player) continue
    const id = Number(key)
    total += levelOf(levels, id) * halfBuildCost(id)
    if (!mortgaged[key]) total += mortgageValue(id)
  }
  return total
}

/** Trả ngay, mở nợ, hay phá sản (BR-CN08-05). */
export function settleCharge(credits: number, amount: number, liquidation: number): 'pay' | 'debt' | 'bankrupt' {
  if (credits >= amount) return 'pay'
  return liquidation >= amount ? 'debt' : 'bankrupt'
}

export type Holdings = {
  owners: Record<string, string>
  levels: Record<string, number>
  mortgaged: Record<string, boolean>
  bank: Bank
}

/**
 * Phá sản (BR-CN08-06): công trình về kho; chủ nợ là người chơi thì nhận lô, phà (thế chấp giữ nguyên),
 * CR và nửa phí mọi cấp; `creditor` rỗng là ngân hàng: lô, phà vô chủ, xoá thế chấp.
 */
export function bankrupt(player: string, creditor: string, credits: number, h: Holdings): { holdings: Holdings; toCreditor: number } {
  const owners = { ...h.owners }
  const levels = { ...h.levels }
  const mortgaged = { ...h.mortgaged }
  const bank = { ...h.bank }
  let buildings = 0
  for (const [key, owner] of Object.entries(h.owners)) {
    if (owner !== player) continue
    const id = Number(key)
    const level = levelOf(levels, id)
    if (level === HOTEL_LEVEL) bank.hotels += 1
    else bank.houses += level
    buildings += level * halfBuildCost(id)
    delete levels[key]
    if (creditor) owners[key] = creditor
    else {
      delete owners[key]
      delete mortgaged[key]
    }
  }
  return { holdings: { owners, levels, mortgaged, bank }, toCreditor: creditor ? credits + buildings : 0 }
}

/** Người thắng khi chỉ còn đúng một người chưa phá sản (BR-CN08-07). */
export function winnerOf(remaining: readonly string[]): string | null {
  return remaining.length === 1 ? remaining[0]! : null
}
