import { BOARD, type Isle, advance, stepsTo, type DeckId } from './board'
import { levelOf } from './build'
import type { Holdings } from './debt'

/**
 * Tác dụng của lá. `gain`, `pay`: CR với ngân hàng; `collect`, `share`: mỗi người khác đưa mình, hay mình đưa mỗi người khác;
 * `percent`: trả theo phần trăm CR đang có; `repair`: trả theo nhà đang có; `move`: tới ô; `station`: tới bến xe kế tiếp;
 * `back`: lùi; `raise`, `collapse`: thêm hay mất một cấp nhà; `lost`: bị cai ngục bắt; `keep`: giữ lại;
 * `pick`: chỉ mặt một người (CN-36), `take`: họ đưa mình, `fine`: họ trả ngân hàng, `give`: mình đưa họ, `split`: chia đôi hoá đơn.
 */
export type CardEffect =
  | { kind: 'gain' | 'pay' | 'collect' | 'share' | 'percent'; amount: number }
  | { kind: 'repair'; perLot: number; perHotel: number }
  | { kind: 'pick'; act: 'take' | 'fine' | 'give' | 'split'; amount: number }
  | { kind: 'move'; tile: number }
  | { kind: 'back'; steps: number }
  | { kind: 'station' | 'raise' | 'collapse' | 'lost' | 'keep' }
export type Card = { name: string; text: string; effect: CardEffect }

/** Hai bộ, mỗi bộ 16 lá, mã `<bộ>-<số>` (BR-CN07-M1). Số 1–6 là bộ cũ: bản lưu cũ còn giữ mã, không đổi nghĩa. */
export const CARDS: Readonly<Record<string, Card>> = {
  'hen-xui-1': { name: 'Trúng số giải khuyến khích', text: 'Đủ tiền mua thêm hai mươi tờ nữa.', effect: { kind: 'gain', amount: 200 } },
  'hen-xui-2': { name: 'App hoàn tiền', text: 'Tiêu một triệu, hoàn một trăm.', effect: { kind: 'gain', amount: 100 } },
  'hen-xui-3': { name: 'Sếp thưởng nóng', text: 'Cầm lẹ, kẻo sếp nhớ ra.', effect: { kind: 'gain', amount: 300 } },
  'hen-xui-4': { name: 'Mừng tuổi muộn', text: 'Tết qua lâu rồi, phong bì vẫn ấm.', effect: { kind: 'gain', amount: 160 } },
  'hen-xui-5': { name: 'Xe ôm quen đường', text: 'Chưa kịp nói địa chỉ đã tới nơi.', effect: { kind: 'move', tile: 0 } },
  'hen-xui-6': { name: 'Thẻ thông hành', text: 'Giơ ra là có sóng lại.', effect: { kind: 'keep' } },
  'hen-xui-7': { name: 'Sinh nhật bất ngờ', text: 'Quà là phong bì, khỏi cần thắt nơ.', effect: { kind: 'collect', amount: 60 } },
  'hen-xui-8': { name: 'Bắt kịp chuyến xe', text: 'Lần đầu trong đời không lỡ chuyến.', effect: { kind: 'station' } },
  'hen-xui-9': { name: 'Vé mời hội chợ', text: 'Vé thì miễn phí, xiên que thì không.', effect: { kind: 'move', tile: 20 } },
  'hen-xui-10': { name: 'Nóc nhà gọi về', text: 'Nóc gọi một tiếng là phải có mặt.', effect: { kind: 'move', tile: 37 } },
  'hen-xui-11': { name: 'Bố vợ cho thợ', text: 'Thợ của bố, gạch cũng của bố.', effect: { kind: 'raise' } },
  'hen-xui-12': { name: 'Thanh lý đồ cũ', text: 'Dọn nhà ra được cả chỉ vàng.', effect: { kind: 'gain', amount: 240 } },
  'hen-xui-13': { name: 'Hụi tới lượt', text: 'May mà chủ hụi chưa chạy.', effect: { kind: 'gain', amount: 400 } },
  'hen-xui-14': { name: 'Gây quỹ gì đó', text: 'Quỹ gì thì chưa nghĩ ra.', effect: { kind: 'collect', amount: 100 } },
  'hen-xui-15': { name: 'Đòi nợ giùm', text: 'Nợ từ thời mẫu giáo cũng đòi.', effect: { kind: 'pick', act: 'take', amount: 150 } },
  'hen-xui-16': { name: 'Mách tổ dân phố', text: 'Khai một người, cả xóm được nhờ.', effect: { kind: 'pick', act: 'fine', amount: 150 } },
  'troi-oi-1': { name: 'Vượt đèn đỏ', text: 'Camera chụp đẹp hơn ảnh thẻ.', effect: { kind: 'pay', amount: 200 } },
  'troi-oi-2': { name: 'Đám cưới người yêu cũ', text: 'Đi thì đau ví, không đi thì đau lòng.', effect: { kind: 'pay', amount: 160 } },
  'troi-oi-3': { name: 'Rớt điện thoại xuống hồ', text: 'Máy chống nước, chủ thì không.', effect: { kind: 'pay', amount: 100 } },
  'troi-oi-4': { name: 'Nhà dột đúng mùa mưa', text: 'Thợ báo giá xong, trời tạnh.', effect: { kind: 'repair', perLot: 40, perHotel: 100 } },
  'troi-oi-5': { name: 'Quên đóng cước', text: 'Nhà mạng nhớ bạn lắm.', effect: { kind: 'lost' } },
  'troi-oi-6': { name: 'Thẻ thông hành', text: 'Của ai đánh rơi, giờ là của bạn.', effect: { kind: 'keep' } },
  'troi-oi-7': { name: 'Quên đồ ở nhà', text: 'Đi được ba ô mới nhớ ra.', effect: { kind: 'back', steps: 3 } },
  'troi-oi-8': { name: 'Khao cả bàn', text: 'Lỡ miệng nói to, rút lại không kịp.', effect: { kind: 'share', amount: 80 } },
  'troi-oi-9': { name: 'Thuế thu nhập', text: 'Càng giàu càng thấm.', effect: { kind: 'percent', amount: 20 } },
  'troi-oi-10': { name: 'Bão về ban đêm', text: 'Mái tôn bay sang xã bên.', effect: { kind: 'collapse' } },
  'troi-oi-11': { name: 'Bị rủ đi check-in', text: 'Đi cho có ảnh, ví tính sau.', effect: { kind: 'move', tile: 18 } },
  'troi-oi-12': { name: 'Đau răng', text: 'Răng sâu một, ví sâu mười.', effect: { kind: 'pay', amount: 140 } },
  'troi-oi-13': { name: 'Chốt đơn lúc 2 giờ sáng', text: 'Sáng dậy không nhớ đã mua gì.', effect: { kind: 'pay', amount: 240 } },
  'troi-oi-14': { name: 'Bạn bè hỏi vay', text: 'Ai cũng hứa mai trả.', effect: { kind: 'share', amount: 50 } },
  'troi-oi-15': { name: 'Rủ đi nhậu', text: 'Rủ một người, chia đôi hoá đơn.', effect: { kind: 'pick', act: 'split', amount: 200 } },
  'troi-oi-16': { name: 'Thua kèo', text: 'Cá cho vui thôi, trả tiền thật.', effect: { kind: 'pick', act: 'give', amount: 150 } },
}

export const DECK_NAMES: Record<DeckId, string> = { 'hen-xui': 'Hên Xui', 'troi-oi': 'Trời Ơi' }

/** Bộ của lá, theo mã. */
export function deckOf(card: string): DeckId {
  return card.startsWith('hen-xui') ? 'hen-xui' : 'troi-oi'
}

/** Lá giữ lại được (Thẻ thông hành). */
export function isPass(card: string): boolean {
  return CARDS[card]?.effect.kind === 'keep'
}

/** `pile`: lá chưa rút, phần tử đầu là lá trên cùng. `used`: lá đã áp, theo thứ tự về. */
export type Deck = { pile: string[]; used: string[] }
/** Hai bộ; thứ tự lá chỉ máy chủ giữ (BR-07). */
export type Decks = { henXui: Deck; troiOi: Deck }
const KEY: Record<DeckId, keyof Decks> = { 'hen-xui': 'henXui', 'troi-oi': 'troiOi' }

/** Fisher–Yates; `random` trong [0, 1) do máy chủ truyền vào (BR-04). */
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export function newDecks(random: () => number): Decks {
  const deck = (id: DeckId): Deck => ({ pile: shuffle(Object.keys(CARDS).filter((c) => deckOf(c) === id), random), used: [] })
  return { henXui: deck('hen-xui'), troiOi: deck('troi-oi') }
}

/** Số lá úp cho người chơi chọn (YC-89). */
export const CARD_CHOICES = 4

/**
 * Úp 4 lá trên cùng, lấy lá thứ `index` (BR-CN07-M2). Ba lá kia trả về bộ rồi xáo lại phần chưa rút: lật ra xem xong cũng
 * không đoán được lần sau. Còn ít hơn 4 lá thì xáo thêm các lá đã dùng của chính bộ đó vào dưới (BR-CN07-03).
 */
export function pickCard(decks: Decks, id: DeckId, index: number, random: () => number): { card: string; offer: string[]; decks: Decks } {
  const deck = decks[KEY[id]]
  const short = deck.pile.length < CARD_CHOICES
  const pile = short ? [...deck.pile, ...shuffle(deck.used, random)] : deck.pile
  const offer = pile.slice(0, CARD_CHOICES)
  const card = offer[index]
  if (card === undefined) throw new Error('Không có lá này')
  return { card, offer, decks: { ...decks, [KEY[id]]: { pile: shuffle(pile.filter((c) => c !== card), random), used: short ? [] : deck.used } } }
}

/** Lá đã áp, hoặc Thẻ thông hành vừa dùng, về cuối đúng bộ của nó (BR-CN07-L1). */
export function returnCard(decks: Decks, card: string): Decks {
  const key = KEY[deckOf(card)]
  return { ...decks, [key]: { pile: decks[key].pile, used: [...decks[key].used, card] } }
}

/** Số CR lá trả hay đòi (với `collect`, `share` là của mỗi người); `ownedLevels` là cấp các ô người rút đang có. Lương khi qua ô 00 không tính ở đây. */
export function cardAmount(card: string, ownedLevels: readonly number[], credits = 0): number {
  const e = CARDS[card]?.effect
  if (e?.kind === 'repair') return ownedLevels.reduce((sum, l) => sum + (l >= 5 ? e.perHotel : l > 0 ? e.perLot : 0), 0)
  if (e?.kind === 'percent') return Math.floor((credits * e.amount) / 100)
  return e && 'amount' in e ? e.amount : 0
}

/**
 * Tiền đổi tay khi lá chỉ mặt trúng `target` (BR-CN36-02); `to` rỗng là ngân hàng. Có bao nhiêu trả bấy nhiêu, không ai
 * mang nợ vì lá này.
 */
export function pointCard(card: string, seat: string, target: string, credits: Record<string, number>): { from: string; to: string; amount: number }[] {
  const e = CARDS[card]?.effect
  if (e?.kind !== 'pick') return []
  const pay = (from: string, to: string, amount: number) => ({ from, to, amount: Math.min(credits[from] ?? 0, amount) })
  const half = Math.ceil(e.amount / 2)
  const moves = {
    take: () => [pay(target, seat, e.amount)],
    fine: () => [pay(target, '', e.amount)],
    give: () => [pay(seat, target, e.amount)],
    split: () => [pay(seat, '', half), pay(target, '', half)],
  }[e.act]()
  return moves.filter((m) => m.amount > 0)
}

/** Lá đưa quân từ `position` tới đâu; null là lá không đưa đi. Đi tới thì qua ô 00 có lương, lùi thì không (BR-CN07-M3). */
export function cardMove(card: string, position: number, isle: Isle = ''): { position: number; passedSalary: boolean } | null {
  const e = CARDS[card]?.effect
  switch (e?.kind) {
    case 'move':
      return advance(position, stepsTo(position, e.tile, isle), isle)
    case 'back':
      return { position: advance(position, -e.steps, isle).position, passedSalary: false }
    case 'station':
      return advance(position, Math.min(...BOARD.filter((t) => t.kind === 'station').map((t) => stepsTo(position, t.id, isle) || Infinity)), isle)
    default:
      return null
  }
}

/** Ô được thêm nhà (ô thấp nhất chưa có khách sạn) hay mất nhà (ô cao nhất) của `player`; bằng cấp thì mã ô nhỏ hơn. null là không có ô nào. */
export function cardLot(kind: 'raise' | 'collapse', player: string, h: Holdings): number | null {
  const lots = BOARD.filter((t) => t.kind === 'lot' && h.owners[t.id] === player).map((t) => ({ tile: t.id, level: levelOf(h.levels, t.id) }))
  const [lot] =
    kind === 'raise' ? lots.filter((l) => l.level < 5).sort((a, b) => a.level - b.level) : lots.filter((l) => l.level > 0).sort((a, b) => b.level - a.level)
  return lot?.tile ?? null
}

/** Dùng Thẻ thông hành đang giữ: bỏ khỏi tay, về cuối bộ (BR-CN07-04). */
export function usePass(
  held: readonly string[],
  card: string,
  decks: Decks,
): { ok: true; held: string[]; decks: Decks } | { ok: false; reason: 'no-card' } {
  if (!isPass(card) || !held.includes(card)) return { ok: false, reason: 'no-card' }
  return { ok: true, held: held.filter((c) => c !== card), decks: returnCard(decks, card) }
}
