import { BOARD, SIGNAL_LOST_TILE, TRANSFER_TILE, advance, pathOf, stepsTo, type Isle } from './board'
import { CARDS, isPass, returnCard, type Decks } from './cards'
import { liquidationValue, type Holdings } from './debt'
import { rentFactor } from './rent'

/*
 * Chuyện bất ngờ lúc sang vòng (CN-38): tên trộm chạy quanh bàn, sóng đánh vali lên bờ, bão, bà con thương.
 * Mỗi việc có vòng riêng trong nhịp 10 vòng, để một lần sang vòng không dồn nhiều chuyện.
 */

const pick = <T>(items: readonly T[], random: () => number): T | undefined => items[Math.floor(random() * items.length)]

// ---------- Tên trộm ----------

export const THIEF_FROM = 3
export const THIEF_TAKE = 20
/** Trong bao có sẵn chừng này lúc mới tới, để bắt được ngay cũng bõ. */
export const THIEF_BAG = 50
export const THIEF_MIN_STEPS = 10
export const THIEF_MAX_STEPS = 20
/** Bị bắt rồi thì vắng chừng này vòng. */
export const THIEF_REST = 3

/** `tile` -1 là đang vắng, `back` là vòng quay lại. */
export type Thief = { tile: number; bag: number; back: number }
export const NO_THIEF: Thief = { tile: -1, bag: 0, back: THIEF_FROM }

/** Ô hắn không dừng: ra đảo thì hết đường chạy, ô Bị Tóm có cai ngục. */
const stop = (tile: number) => (tile === SIGNAL_LOST_TILE || tile === TRANSFER_TILE ? tile + 1 : tile)

/**
 * Hết vòng: chưa có mặt thì tới một ô trống người; có mặt rồi thì chạy 10–20 ô, móc túi 20 CR của mỗi quân nằm trên đường
 * (BR-CN38-04). `seats` là người còn trong ván, bỏ người đang ở tù.
 */
export function thiefMove(
  thief: Thief,
  round: number,
  seats: readonly { id: string; position: number; credits: number }[],
  random: () => number,
  isle: Isle = '',
): { thief: Thief; from: number; robbed: { id: string; amount: number }[] } {
  if (thief.tile < 0) {
    if (round < thief.back) return { thief, from: -1, robbed: [] }
    const free = BOARD.map((t) => t.id).filter((id) => stop(id) === id && !seats.some((s) => s.position === id))
    return { thief: { tile: pick(free, random)!, bag: THIEF_BAG, back: 0 }, from: -1, robbed: [] }
  }
  const steps = THIEF_MIN_STEPS + Math.floor(random() * (THIEF_MAX_STEPS - THIEF_MIN_STEPS + 1))
  const tile = stop(advance(thief.tile, steps, isle).position)
  const run = stepsTo(thief.tile, tile, isle)
  const robbed = seats
    .map((s) => ({ id: s.id, ahead: stepsTo(thief.tile, s.position, isle), amount: Math.min(THIEF_TAKE, s.credits) }))
    .filter((s) => s.ahead > 0 && s.ahead <= run && s.amount > 0)
    .sort((a, b) => a.ahead - b.ahead)
    .map(({ id, amount }) => ({ id, amount }))
  return { thief: { ...thief, tile, bag: thief.bag + robbed.reduce((n, r) => n + r.amount, 0) }, from: thief.tile, robbed }
}

/** Đứng đúng ô hắn đang trốn: lấy cả bao (BR-CN38-05). */
export function catchThief(thief: Thief, tile: number, round: number): { thief: Thief; bag: number } | null {
  return thief.tile >= 0 && thief.tile === tile ? { thief: { tile: -1, bag: 0, back: round + THIEF_REST + 1 }, bag: thief.bag } : null
}

// ---------- Của trôi dạt ----------

/**
 * Trong vali có gì (YC-164, YC-173); `amount` là CR lúc thuê chưa tăng, âm là mất. `gift`: `pass` là một Thẻ thông hành, `brick` là
 * thêm một cấp nhà, `scale` là một Vảy Rồng (miễn một lần trả thuê, như ô Vảy Rồng). Trung bình khoảng 50 CR. Bản lưu giữ số thứ tự món: chỉ thêm vào cuối.
 */
export type DriftGift = 'pass' | 'brick' | 'scale'
export type Drift = { name: string; text: string; amount: number; gift?: DriftGift }
export const DRIFTS: readonly Drift[] = [
  { name: 'Một chiếc dép tổ ong', text: 'Chiếc còn lại chắc ở bờ bên kia.', amount: 10 },
  { name: 'Thùng mì tôm', text: 'Hạn dùng còn hai ngày, ăn vội.', amount: 30 },
  { name: 'Ví ai đánh rơi', text: 'Trong ví có ảnh thẻ, xấu quá không dám trả.', amount: 60 },
  { name: 'Loa kẹo kéo', text: 'Bán ngay kẻo hàng xóm đập.', amount: 80 },
  { name: 'Vali của đại gia', text: 'Toàn áo hoa, may mà túi áo có tiền.', amount: 120 },
  { name: 'Hũ vàng của bà Hai', text: 'Bà Hai nào thì chưa ai nhận.', amount: 200 },
  { name: 'Thẻ thông hành', text: 'Ướt mà vẫn quẹt được. Bị bắt thì giơ ra.', amount: 0, gift: 'pass' },
  { name: 'Thùng gạch trôi sông', text: 'Gạch của ai không biết, nhà thì của mình.', amount: 0, gift: 'brick' },
  { name: 'Ổ kiến lửa', text: 'Mở nắp ra mới biết ai ở trong.', amount: -20 },
  { name: 'Vảy rồng', text: 'Lần trả thuê kế tiếp được miễn.', amount: 0, gift: 'scale' },
]
const DRIFT_WEIGHTS = [14, 18, 20, 14, 10, 6, 5, 5, 8, 5]

/** Sóng to đánh vali lên một ô ở các vòng tận cùng 2 và 8, khi trên bờ chưa có cái nào; -1 là không. */
export function driftAt(round: number, lying: number, taken: readonly number[], random: () => number): number {
  if (lying >= 0 || (round % 10 !== 2 && round % 10 !== 8)) return -1
  return pick(BOARD.map((t) => t.id).filter((id) => stop(id) === id && !taken.includes(id)), random) ?? -1
}

/** Mở vali: món thứ mấy trong `DRIFTS`. `can`: còn thẻ thông hành để cho không, người mở có ô để thêm nhà không, đã giữ vảy chưa; không nhận được thì bỏ món đó ra. */
export function openDrift(random: () => number, can: Readonly<Record<DriftGift, boolean>>): number {
  const weights = DRIFT_WEIGHTS.map((w, i) => (DRIFTS[i]!.gift && !can[DRIFTS[i]!.gift!] ? 0 : w))
  let left = random() * weights.reduce((a, b) => a + b, 0)
  const at = weights.findIndex((w) => (left -= w) < 0)
  return at < 0 ? 0 : at
}

/** Món đó đáng bao nhiêu ở vòng này: tiền được thì nhân như tiền thuê, xui thì chỉ mất chút xíu, có ít hơn thì mất hết phần đang có. */
export function driftAmount(item: number, round: number, credits: number): number {
  const { amount } = DRIFTS[item]!
  return amount < 0 ? -Math.min(-amount, credits) : amount * rentFactor(round)
}

/** Lấy một Thẻ thông hành còn nằm trong hai bộ; null là cả hai lá đang có người giữ. */
export function takePass(decks: Decks): { card: string; decks: Decks } | null {
  for (const key of ['henXui', 'troiOi'] as const) {
    const { pile, used } = decks[key]
    const card = [...pile, ...used].find(isPass)
    if (card) return { card, decks: { ...decks, [key]: { pile: pile.filter((c) => c !== card), used: used.filter((c) => c !== card) } } }
  }
  return null
}

/** Quân đi tới `to` thì có tới hay đi ngang ô `tile` không; `steps` là số ô vừa đi. */
export function passes(to: number, steps: number, tile: number, isle: Isle = ''): boolean {
  return tile >= 0 && pathOf(isle).includes(to) && stepsTo(tile, to, isle) < steps
}

// ---------- Bão ----------

/** Báo trước một vòng: vòng 13, 23, 33…; vào bờ vòng sau. */
export const STORM_FROM = 13
/** Mỗi trận quật nhiều nhất chừng này ô, nhà cao chịu trước (BR-CN38-07). */
export const STORM_HITS = 2

/** Các ô có nhà ở một cạnh; cạnh 0 là ô 1–9, 1 là 11–19, 2 là 21–29, 3 là 31–39. */
export function stormLots(side: number, h: Holdings): number[] {
  return BOARD.filter((t) => t.kind === 'lot' && Math.floor(t.id / 10) === side && (h.levels[t.id] ?? 0) > 0).map((t) => t.id)
}

/** Những ô mất một cấp khi bão vào cạnh `side`: nhà cao trước, bằng nhau thì mã ô nhỏ trước. */
export function stormHits(side: number, h: Holdings): number[] {
  return stormLots(side, h).sort((a, b) => h.levels[b]! - h.levels[a]! || a - b).slice(0, STORM_HITS)
}

/** Bão sắp vào cạnh nào; -1 là vòng này không có tin bão, hay chưa cạnh nào có nhà. */
export function stormWarning(round: number, h: Holdings, random: () => number): number {
  if (round < STORM_FROM || round % 10 !== STORM_FROM % 10) return -1
  return pick([0, 1, 2, 3].filter((side) => stormLots(side, h).length > 0), random) ?? -1
}

// ---------- Bà con thương ----------

/** Người ít của nhất (CR cộng tiền bán hết nhà đất) ở các vòng tận cùng 7; bằng nhau thì không ai được. */
export function poorestAt(round: number, credits: Readonly<Record<string, number>>, h: Holdings): string {
  if (round % 10 !== 7) return ''
  const [least, next] = Object.keys(credits)
    .map((id) => ({ id, worth: liquidationValue(id, credits[id]!, h.owners, h.levels, round) }))
    .sort((a, b) => a.worth - b.worth)
  return least && next && least.worth < next.worth ? least.id : ''
}

/** Lá Hên Xui bà con dúi cho: lá cho tiền đầu tiên trong bộ, không phải tới lượt nên không đi đâu cả. */
export function kindCard(decks: Decks): { card: string; decks: Decks } {
  const { pile, used } = decks.henXui
  const card = [...pile, ...used].find((c) => CARDS[c]?.effect.kind === 'gain')!
  const without = (cards: string[]) => cards.filter((c) => c !== card)
  return { card, decks: returnCard({ ...decks, henXui: { pile: without(pile), used: without(used) } }, card) }
}
