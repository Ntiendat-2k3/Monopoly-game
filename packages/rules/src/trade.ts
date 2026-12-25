import { DISTRICTS, type DistrictId, lotsIn, priceOf } from './board'
import { type Levels, levelOf } from './build'
import { isPass } from './cards'
import type { Owners } from './rent'
import { investedIn } from './takeover'

/**
 * Một bên của đề nghị: ô (đất, bến xe, công ty), CR, Thẻ thông hành (BR-CN09-01, Q-14).
 * `prices` xếp theo `tiles`: bên kia trả chừng đó cho từng ô (CN-34); thiếu hay rỗng là không tính tiền ô.
 */
export type TradeSide = { tiles: number[]; credits: number; cards: string[]; prices?: number[] }
/** `from` đưa `give`, lấy `get` của `to`. */
export type TradeOffer = { from: string; to: string; give: TradeSide; get: TradeSide }
/** Tài sản hiện tại; `active`: người chưa phá sản. */
export type TradeAssets = {
  owners: Owners
  credits: Readonly<Record<string, number>>
  cards: Readonly<Record<string, readonly string[]>>
  active: readonly string[]
}
export type TradeReason = 'bad-trade' | 'not-owner' | 'no-card' | 'not-enough-credits'

/** Thời gian chờ trả lời một đề nghị (BR-CN09-05). */
export const TRADE_TIMEOUT_MS = 30_000
/** Một đề nghị được trả giá qua lại tối đa chừng này lần (BR-CN34-03). */
export const TRADE_COUNTERS = 3

const sum = (list: readonly number[] = []) => list.reduce((n, x) => n + x, 0)

/** Bù trừ hai bên còn một khoản: dương là `from` trả `to`, âm là ngược lại (BR-CN34-02). */
export function tradeNet({ give, get }: Pick<TradeOffer, 'give' | 'get'>): number {
  return sum(get.prices) + give.credits - sum(give.prices) - get.credits
}

function sideOk(s: TradeSide): boolean {
  return (
    Array.isArray(s.tiles) &&
    Array.isArray(s.cards) &&
    Number.isInteger(s.credits) &&
    s.credits >= 0 &&
    s.tiles.every((t) => Number.isInteger(t) && priceOf(t) !== null) &&
    s.cards.every((c) => typeof c === 'string' && isPass(c)) &&
    (!s.prices?.length || (s.prices.length === s.tiles.length && s.prices.every((p) => Number.isInteger(p) && p >= 0)))
  )
}

function isEmpty(s: TradeSide): boolean {
  return s.tiles.length === 0 && s.cards.length === 0 && s.credits === 0
}

/** Kiểm đề nghị với tài sản hiện tại; thứ tự: bad-trade → not-owner → no-card → not-enough-credits. */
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
  const holds = (p: string, c: string) => (a.cards[p] ?? []).includes(c)
  if (give.cards.some((c) => !holds(from, c)) || get.cards.some((c) => !holds(to, c))) return { ok: false, reason: 'no-card' }
  // Chỉ bên phải bù mới cần có tiền, và chỉ cần đủ khoản bù.
  const net = tradeNet(offer)
  if ((a.credits[from] ?? 0) < net || (a.credits[to] ?? 0) < -net) return { ok: false, reason: 'not-enough-credits' }
  return { ok: true }
}

/** Áp đề nghị đã kiểm: chuyển ô, CR, thẻ. Nhà đi theo đất nên không đụng cấp nhà (BR-CN09-L1). */
export function applyTrade(
  offer: TradeOffer,
  a: TradeAssets,
): { owners: Record<string, string>; credits: Record<string, number>; cards: Record<string, string[]> } {
  const { from, to, give, get } = offer
  const owners = { ...a.owners }
  for (const t of give.tiles) owners[String(t)] = to
  for (const t of get.tiles) owners[String(t)] = from
  const credits = { ...a.credits }
  const net = tradeNet(offer)
  credits[from] = (credits[from] ?? 0) - net
  credits[to] = (credits[to] ?? 0) + net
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
 * Gợi ý giao dịch để `player` đủ khu (BR-CN23-01, 02). Đổi lô mà cả hai cùng đủ khu thì chỉ bù chênh lệch;
 * không thì mua đứt với giá mua cộng nửa giá cả khu. Ô có nhà thì cộng tiền đã xây (BR-CN23-L1). Trả thêm nửa khu, vì người bán đang giao cho đối thủ một khu trọn.
 */
export function suggestTrades(player: string, owners: Owners, partners: readonly string[], levels: Levels = {}): TradeSuggestion[] {
  const worth = (tiles: readonly number[]) => tiles.reduce((n, t) => n + investedIn(t, levelOf(levels, t)), 0)
  return DISTRICTS.flatMap((district) => {
    const need = missingFrom(player, district, owners)
    if (!need || need.from === player || !partners.includes(need.from)) return []
    const back = DISTRICTS.filter((d) => d !== district)
      .map((d) => missingFrom(need.from, d, owners))
      .find((m) => m?.from === player)
    const give = back?.tiles ?? []
    const cash = back ? worth(need.tiles) - worth(give) : worth(need.tiles) + Math.floor(lotsIn(district).reduce((n, t) => n + t.price, 0) / 2)
    const offer: TradeOffer = {
      from: player,
      to: need.from,
      give: { tiles: give, credits: Math.max(cash, 0), cards: [] },
      get: { tiles: need.tiles, credits: Math.max(-cash, 0), cards: [] },
    }
    return [{ district, offer }]
  })
}
