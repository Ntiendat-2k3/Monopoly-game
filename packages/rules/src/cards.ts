import type { DeckId } from './board'

/** Tác dụng của lá. `gain`, `pay`: CR; `repair`: trả theo nhà đang có; `home`: tới ô 00; `lost`: ra ô 10; `keep`: giữ lại. */
export type CardEffect =
  | { kind: 'gain' | 'pay'; amount: number }
  | { kind: 'repair'; perLot: number; perHotel: number }
  | { kind: 'home' | 'lost' | 'keep' }
export type Card = { name: string; text: string; effect: CardEffect }

/** Hai bộ, mỗi bộ 6 lá, mã `<bộ>-<số>` (BR-CN07-L1; chủ dự án duyệt 24-12-2026). */
export const CARDS: Readonly<Record<string, Card>> = {
  'hen-xui-1': { name: 'Trúng số giải khuyến khích', text: 'Đủ tiền mua thêm mười tờ nữa.', effect: { kind: 'gain', amount: 100 } },
  'hen-xui-2': { name: 'App hoàn tiền', text: 'Tiêu một triệu, hoàn năm chục.', effect: { kind: 'gain', amount: 50 } },
  'hen-xui-3': { name: 'Sếp thưởng nóng', text: 'Cầm lẹ, kẻo sếp nhớ ra.', effect: { kind: 'gain', amount: 150 } },
  'hen-xui-4': { name: 'Mừng tuổi muộn', text: 'Tết qua lâu rồi, phong bì vẫn ấm.', effect: { kind: 'gain', amount: 80 } },
  'hen-xui-5': { name: 'Xe ôm quen đường', text: 'Chưa kịp nói địa chỉ đã tới nơi.', effect: { kind: 'home' } },
  'hen-xui-6': { name: 'Thẻ thông hành', text: 'Giơ ra là có sóng lại.', effect: { kind: 'keep' } },
  'troi-oi-1': { name: 'Vượt đèn đỏ', text: 'Camera chụp đẹp hơn ảnh thẻ.', effect: { kind: 'pay', amount: 100 } },
  'troi-oi-2': { name: 'Đám cưới người yêu cũ', text: 'Đi thì đau ví, không đi thì đau lòng.', effect: { kind: 'pay', amount: 80 } },
  'troi-oi-3': { name: 'Rớt điện thoại xuống hồ', text: 'Máy chống nước, chủ thì không.', effect: { kind: 'pay', amount: 50 } },
  'troi-oi-4': { name: 'Nhà dột đúng mùa mưa', text: 'Thợ báo giá xong, trời tạnh.', effect: { kind: 'repair', perLot: 20, perHotel: 50 } },
  'troi-oi-5': { name: 'Quên đóng cước', text: 'Nhà mạng nhớ bạn lắm.', effect: { kind: 'lost' } },
  'troi-oi-6': { name: 'Thẻ thông hành', text: 'Của ai đánh rơi, giờ là của bạn.', effect: { kind: 'keep' } },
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

/** Rút lá trên cùng của một bộ; hết lá chưa rút thì xáo các lá đã dùng của chính bộ đó (BR-CN07-03). */
export function drawCard(decks: Decks, id: DeckId, random: () => number): { card: string; decks: Decks } {
  const deck = decks[KEY[id]]
  const fresh = deck.pile.length === 0
  const [card, ...pile] = fresh ? shuffle(deck.used, random) : deck.pile
  if (card === undefined) throw new Error('Bộ thẻ rỗng')
  return { card, decks: { ...decks, [KEY[id]]: { pile, used: fresh ? [] : deck.used } } }
}

/** Lá đã áp, hoặc Thẻ thông hành vừa dùng, về cuối đúng bộ của nó (BR-CN07-L1). */
export function returnCard(decks: Decks, card: string): Decks {
  const key = KEY[deckOf(card)]
  return { ...decks, [key]: { pile: decks[key].pile, used: [...decks[key].used, card] } }
}

/** Số CR lá trả hay đòi; `ownedLevels` là cấp các ô người rút đang có. Lương ở ô 00 không tính ở đây. */
export function cardAmount(card: string, ownedLevels: readonly number[]): number {
  const e = CARDS[card]?.effect
  if (e?.kind === 'repair') return ownedLevels.reduce((sum, l) => sum + (l >= 5 ? e.perHotel : l > 0 ? e.perLot : 0), 0)
  return e && 'amount' in e ? e.amount : 0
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
