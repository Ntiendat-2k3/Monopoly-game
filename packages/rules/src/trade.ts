import { BOARD, DISTRICTS, type DistrictId, lotsIn, priceOf } from './board'
import { type Levels, levelOf } from './build'
import { cardKind } from './cards'
import type { Owners } from './rent'

/** Một bên của đề nghị: ô (lô, phà), CR, Thẻ thông hành (BR-CN09-01, Q-14). */
export type TradeSide = { tiles: number[]; credits: number; cards: string[] }
/** `from` đưa `give`, lấy `get` của `to`. */
export type TradeOffer = { from: string; to: string; give: TradeSide; get: TradeSide }
/** Tài sản hiện tại; `active`: người chưa phá sản. */
export type TradeAssets = {
  owners: Owners
  levels: Levels
  credits: Readonly<Record<string, number>>
  cards: Readonly<Record<string, readonly string[]>>
  active: readonly string[]
}
export type TradeReason = 'bad-trade' | 'not-owner' | 'has-buildings' | 'no-card' | 'not-enough-credits'

/** Thời gian chờ trả lời một đề nghị (BR-CN09-05). */
export const TRADE_TIMEOUT_MS = 30_000

function sideOk(s: TradeSide): boolean {
  return (
    Array.isArray(s.tiles) &&
    Array.isArray(s.cards) &&
    Number.isInteger(s.credits) &&
    s.credits >= 0 &&
    s.tiles.every((t) => Number.isInteger(t) && priceOf(t) !== null) &&
    s.cards.every((c) => typeof c === 'string' && cardKind(c) === 'pass')
  )
}

function isEmpty(s: TradeSide): boolean {
  return s.tiles.length === 0 && s.cards.length === 0 && s.credits === 0
}

/** Lô thuộc khu còn công trình (BR-CN09-02); phà luôn được. */
function inBuiltDistrict(tileId: number, levels: Levels): boolean {
  const tile = BOARD[tileId]
  return tile?.kind === 'lot' && lotsIn(tile.district).some((t) => levelOf(levels, t.id) > 0)
}

/** Kiểm đề nghị với tài sản hiện tại; thứ tự: bad-trade → not-owner → has-buildings → no-card → not-enough-credits. */
export function checkTrade(offer: TradeOffer, a: TradeAssets): { ok: true } | { ok: false; reason: TradeReason } {
  const { from, to, give, get } = offer
  if (!give || !get || !sideOk(give) || !sideOk(get)) return { ok: false, reason: 'bad-trade' }
  if (from === to || !a.active.includes(from) || !a.active.includes(to)) return { ok: false, reason: 'bad-trade' }
  if (isEmpty(give) && isEmpty(get)) return { ok: false, reason: 'bad-trade' }
  const tiles = [...give.tiles, ...get.tiles]
  const cards = [...give.cards, ...get.cards]
  if (new Set(tiles).size !== tiles.length || new Set(cards).size !== cards.length) return { ok: false, reason: 'bad-trade' }
  if (give.tiles.some((t) => a.owners[String(t)] !== from) || get.tiles.some((t) => a.owners[String(t)] !== to)) {
    return { ok: false, reason: 'not-owner' }
  }
  if (tiles.some((t) => inBuiltDistrict(t, a.levels))) return { ok: false, reason: 'has-buildings' }
  const holds = (p: string, c: string) => (a.cards[p] ?? []).includes(c)
  if (give.cards.some((c) => !holds(from, c)) || get.cards.some((c) => !holds(to, c))) return { ok: false, reason: 'no-card' }
  if ((a.credits[from] ?? 0) < give.credits || (a.credits[to] ?? 0) < get.credits) {
    return { ok: false, reason: 'not-enough-credits' }
  }
  return { ok: true }
}

/** Áp đề nghị đã kiểm: chuyển ô, CR, thẻ. Không đụng cấp nhà và thế chấp (BR-CN09-03). */
export function applyTrade(
  offer: TradeOffer,
  a: TradeAssets,
): { owners: Record<string, string>; credits: Record<string, number>; cards: Record<string, string[]> } {
  const { from, to, give, get } = offer
  const owners = { ...a.owners }
  for (const t of give.tiles) owners[String(t)] = to
  for (const t of get.tiles) owners[String(t)] = from
  const credits = { ...a.credits }
  credits[from] = (credits[from] ?? 0) - give.credits + get.credits
  credits[to] = (credits[to] ?? 0) - get.credits + give.credits
  const cards: Record<string, string[]> = {}
  for (const [p, list] of Object.entries(a.cards)) cards[p] = [...list]
  cards[from] = [...(cards[from] ?? []).filter((c) => !give.cards.includes(c)), ...get.cards]
  cards[to] = [...(cards[to] ?? []).filter((c) => !get.cards.includes(c)), ...give.cards]
  return { owners, credits, cards }
}

/** Một cách đủ khu `district` bằng giao dịch (CN-23). */
export type TradeSuggestion = { district: DistrictId; offer: TradeOffer }

/** Khu mà `player` có ít nhất một lô và mọi lô còn thiếu đều của cùng một người khác. */
function missingFrom(player: string, district: DistrictId, owners: Owners): { from: string; tiles: number[] } | null {
  const lots = lotsIn(district)
  const rest = lots.filter((t) => owners[String(t.id)] !== player)
  const from = rest[0] && owners[String(rest[0].id)]
  if (!from || rest.length === lots.length || rest.some((t) => owners[String(t.id)] !== from)) return null
  return { from, tiles: rest.map((t) => t.id) }
}

/**
 * Gợi ý giao dịch để `player` đủ khu (BR-CN23-01, 02). Đổi lô mà cả hai cùng đủ khu thì chỉ bù chênh lệch giá mua;
 * không thì mua đứt với giá mua cộng nửa giá cả khu, vì người bán đang giao cho đối thủ một khu trọn.
 */
export function suggestTrades(player: string, owners: Owners, partners: readonly string[]): TradeSuggestion[] {
  const sum = (tiles: readonly number[]) => tiles.reduce((n, t) => n + (priceOf(t) ?? 0), 0)
  return DISTRICTS.flatMap((district) => {
    const need = missingFrom(player, district, owners)
    if (!need || need.from === player || !partners.includes(need.from)) return []
    const back = DISTRICTS.filter((d) => d !== district)
      .map((d) => missingFrom(need.from, d, owners))
      .find((m) => m?.from === player)
    const give = back?.tiles ?? []
    const cash = back ? sum(need.tiles) - sum(give) : sum(need.tiles) + Math.floor(sum(lotsIn(district).map((t) => t.id)) / 2)
    const offer: TradeOffer = {
      from: player,
      to: need.from,
      give: { tiles: give, credits: Math.max(cash, 0), cards: [] },
      get: { tiles: need.tiles, credits: Math.max(-cash, 0), cards: [] },
    }
    return [{ district, offer }]
  })
}
