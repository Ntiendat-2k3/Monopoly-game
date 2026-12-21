import { payRent } from './rent'

/** Ô Phí hạ tầng và số CR phải trả ngân hàng (BR-CN07-01, Q-04). */
export const INFRA_TILE = 15
export const INFRA_FEE = 100
/** Ô Phong bì: rút một lá từ bộ thẻ chung (YC-16). */
export const EVENT_TILES: readonly number[] = [3, 12, 20]

export type CardKind = 'courier' | 'maintenance' | 'pass'
export const CARD_NAMES: Record<CardKind, string> = {
  courier: 'Thư chuyển phát nhanh',
  maintenance: 'Bảo trì máy phát',
  pass: 'Thẻ thông hành',
}
/** Bộ 6 lá: mỗi lá mẫu 2 bản, mỗi bản một mã riêng (BR-CN07-02, Q-05). */
export const DECK_IDS: readonly string[] = ['courier-1', 'courier-2', 'maintenance-1', 'maintenance-2', 'pass-1', 'pass-2']
const COURIER_CR = 80
const MAINTENANCE_PER_LOT = 20
const MAINTENANCE_PER_HOTEL = 50

export function cardKind(id: string): CardKind {
  return id.split('-')[0] as CardKind
}

/** `pile`: lá chưa rút, phần tử đầu là lá trên cùng. `used`: lá đã áp, theo thứ tự về. Chỉ máy chủ giữ (BR-07). */
export type Deck = { pile: string[]; used: string[] }

/** Fisher–Yates; `random` trong [0, 1) do máy chủ truyền vào (BR-04). */
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export function newDeck(random: () => number): Deck {
  return { pile: shuffle(DECK_IDS, random), used: [] }
}

/** Rút lá trên cùng; hết lá chưa rút thì xáo các lá đã dùng thành bộ mới (BR-CN07-03). */
export function draw(deck: Deck, random: () => number): { card: string; deck: Deck } {
  const pile = deck.pile.length > 0 ? deck.pile : shuffle(deck.used, random)
  const used = deck.pile.length > 0 ? deck.used : []
  const [card, ...rest] = pile
  if (card === undefined) throw new Error('Bộ thẻ rỗng')
  return { card, deck: { pile: rest, used } }
}

/** Lá đã áp (hoặc Thẻ thông hành vừa dùng) về cuối bộ. */
export function returnCard(deck: Deck, card: string): Deck {
  return { pile: deck.pile, used: [...deck.used, card] }
}

/**
 * Hiệu ứng của lá cho người rút (BR-CN07-02): `amount` là CR lá trả hay đòi, `paid` là CR đã trả
 * (thiếu thì trả hết số đang có, BR-CN07-05). `ownedLevels` là cấp các lô người rút sở hữu.
 */
export function cardEffect(
  id: string,
  credits: number,
  ownedLevels: readonly number[],
): { credits: number; amount: number; paid: number; keep: boolean } {
  switch (cardKind(id)) {
    case 'courier':
      return { credits: credits + COURIER_CR, amount: COURIER_CR, paid: 0, keep: false }
    case 'maintenance': {
      const amount = ownedLevels.reduce(
        (sum, level) => sum + (level >= 5 ? MAINTENANCE_PER_HOTEL : level > 0 ? MAINTENANCE_PER_LOT : 0),
        0,
      )
      const r = payRent(credits, amount)
      return { credits: r.credits, amount, paid: r.paid, keep: false }
    }
    case 'pass':
      return { credits, amount: 0, paid: 0, keep: true }
  }
}

/** Dùng Thẻ thông hành đang giữ: bỏ khỏi tay, về cuối bộ (BR-CN07-04). */
export function usePass(
  held: readonly string[],
  cardId: string,
  deck: Deck,
): { ok: true; held: string[]; deck: Deck } | { ok: false; reason: 'no-card' } {
  if (cardKind(cardId) !== 'pass' || !held.includes(cardId)) return { ok: false, reason: 'no-card' }
  return { ok: true, held: held.filter((c) => c !== cardId), deck: returnCard(deck, cardId) }
}

/** Trả Phí hạ tầng ô 15 (BR-CN07-01). */
export function payFee(credits: number): { credits: number; paid: number } {
  return payRent(credits, INFRA_FEE)
}
