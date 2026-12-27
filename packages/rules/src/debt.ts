import { BOARD, buildCostOf, priceOf } from './board'
import { levelOf, type Levels } from './build'
import { rentFactor, type Owners } from './rent'

/** Bán ở một ô: `levels` cấp nhà, và cả đất nếu `land` (BR-CN08-L3). */
export type Sale = { tile: number; levels: number; land: boolean }
export type Holdings = { owners: Record<string, string>; levels: Record<string, number> }

/** Bán lại được 2/3 số tiền đã bỏ ra, làm tròn tới 5 CR; từ vòng tiền thuê bắt đầu tăng thì được đủ, không bao giờ lời (YC-169). */
const resale = (paid: number, round: number) => (rentFactor(round) > 1 ? paid : Math.round((paid * 2) / 3 / 5) * 5)

/** Bán lại một cấp nhà; đất, bến xe hay công ty (BR-CN08-L2). */
export function houseSaleValue(tileId: number, round: number): number {
  return resale(buildCostOf(tileId), round)
}
export function landSaleValue(tileId: number, round: number): number {
  return resale(priceOf(tileId) ?? 0, round)
}
export function saleValue(s: Sale, round: number): number {
  return s.levels * houseSaleValue(s.tile, round) + (s.land ? landSaleValue(s.tile, round) : 0)
}

/** Kiểm cả danh sách bán rồi trả tài sản còn lại; sai một dòng thì không bán gì (BR-CN08-L3). */
export function checkSales(
  sales: readonly Sale[],
  player: string,
  h: { owners: Owners; levels: Levels },
  round: number,
):
  | { ok: true; raised: number; holdings: Holdings }
  | { ok: false; reason: 'bad-command' | 'not-owner' | 'no-building' | 'has-buildings' } {
  const owners = { ...h.owners }
  const levels = { ...h.levels }
  if (new Set(sales.map((s) => s.tile)).size !== sales.length) return { ok: false, reason: 'bad-command' }
  let raised = 0
  for (const s of sales) {
    if (owners[String(s.tile)] !== player) return { ok: false, reason: 'not-owner' }
    const left = levelOf(levels, s.tile) - s.levels
    if (left < 0) return { ok: false, reason: 'no-building' }
    if (s.land && left > 0) return { ok: false, reason: 'has-buildings' }
    if (left > 0) levels[String(s.tile)] = left
    else delete levels[String(s.tile)]
    if (s.land) delete owners[String(s.tile)]
    raised += saleValue(s, round)
  }
  return { ok: true, raised, holdings: { owners, levels } }
}

/** CR cộng tiền bán hết mọi nhà, đất (BR-CN08-L4). */
export function liquidationValue(player: string, credits: number, owners: Owners, levels: Levels, round: number): number {
  return BOARD.reduce(
    (sum, { id }) => (owners[String(id)] === player ? sum + saleValue({ tile: id, levels: levelOf(levels, id), land: true }, round) : sum),
    credits,
  )
}

/** Trả ngay, mở nợ, hay phá sản (BR-CN08-05). */
export function settleCharge(credits: number, amount: number, liquidation: number): 'pay' | 'debt' | 'bankrupt' {
  if (credits >= amount) return 'pay'
  return liquidation >= amount ? 'debt' : 'bankrupt'
}

/**
 * Phá sản (BR-CN08-L5): nhà bán lại theo giá của vòng đó. Chủ nợ là người chơi thì nhận tiền và đất trống;
 * `creditor` rỗng là ngân hàng: mọi ô về vô chủ.
 */
export function bankrupt(player: string, creditor: string, credits: number, h: Holdings, round: number): { holdings: Holdings; toCreditor: number } {
  const owners = { ...h.owners }
  const levels = { ...h.levels }
  let buildings = 0
  for (const [key, owner] of Object.entries(h.owners)) {
    if (owner !== player) continue
    buildings += levelOf(levels, Number(key)) * houseSaleValue(Number(key), round)
    delete levels[key]
    if (creditor) owners[key] = creditor
    else delete owners[key]
  }
  return { holdings: { owners, levels }, toCreditor: creditor ? credits + buildings : 0 }
}

/** Người thắng khi chỉ còn đúng một người chưa phá sản (BR-CN08-07). */
export function winnerOf(remaining: readonly string[]): string | null {
  return remaining.length === 1 ? remaining[0]! : null
}
