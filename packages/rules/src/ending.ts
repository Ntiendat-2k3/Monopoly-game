import { buildCostOf, priceOf } from './board'

/** Số liệu cả ván của một người, máy chủ cộng dồn (CN-28). */
export type Tally = {
  rentIn: number
  rentOut: number
  /** Số lần bị đưa ra đảo */
  jailed: number
  /** Số cấp nhà đã xây */
  built: number
  /** Số lần mua lại đất của người khác */
  taken: number
  /** CR đã cho người khác vay, kể cả tiền thuê cho ghi nợ (CN-36) */
  lent: number
  /** CR đã vay của bạn hay của ngân hàng */
  borrowed: number
  /** CR đã lì xì và đã bớt tiền thuê */
  kind: number
  /** Số lần trả giá, ra điều kiện khác */
  haggled: number
  /** CR đã góp cống cho rồng, số lần bắt được trộm (CN-38) */
  given: number
  busted: number
  /** Số lần làm ma hù được người (CN-40) */
  scares: number
  /** Thứ hạng lúc ra khỏi ván; 0 là còn trong ván */
  place: number
}

export type TitleId = 'ghost' | 'lender' | 'borrower' | 'saint' | 'haggler' | 'hunter' | 'bearer' | 'landlord' | 'payer' | 'prisoner' | 'builder' | 'grabber' | 'last' | 'early' | 'tourist'
export type Title = { id: TitleId; value: number }

/** Tổng tài sản: tiền mặt, giá mua đất và tiền xây đã bỏ ra (BR-CN28-07). */
export function netWorth(player: string, credits: number, owners: Record<string, string>, levels: Record<string, number>): number {
  return Object.entries(owners).reduce((sum, [tile, owner]) => (owner === player ? sum + (priceOf(Number(tile)) ?? 0) + (levels[tile] ? levels[tile] * buildCostOf(Number(tile)) : 0) : sum), credits)
}

/** Xếp từ nhất tới bét: người còn trong ván trước, rồi theo thứ hạng lúc ra khỏi ván. */
export function ranking<T extends { place: number; bankrupt: boolean }>(players: Record<string, T>): string[] {
  // Ván mở trước giao thức 22 có người ra ván mà chưa ghi thứ hạng: cho đứng cuối.
  const key = (p: T) => (!p.bankrupt ? 0 : p.place || 99)
  return Object.keys(players).sort((a, b) => key(players[a]!) - key(players[b]!))
}

/** Danh hiệu lấy theo người đứng đầu từng số liệu; số dưới mức này thì chưa đáng gọi tên. Cách đối xử với nhau xét trước (BR-CN36-03). */
const RECORDS = [
  ['ghost', 'scares', 1],
  ['lender', 'lent', 100],
  ['borrower', 'borrowed', 100],
  ['saint', 'kind', 50],
  ['haggler', 'haggled', 2],
  ['hunter', 'busted', 1],
  ['bearer', 'given', 100],
  ['landlord', 'rentIn', 1],
  ['payer', 'rentOut', 1],
  ['prisoner', 'jailed', 2],
  ['builder', 'built', 3],
  ['grabber', 'taken', 1],
] as const

/** Mỗi người đúng một danh hiệu, không ai trùng danh hiệu theo số liệu (BR-CN28-08). `rank` xếp từ nhất tới bét. */
export function awardTitles(rank: readonly string[], tally: Record<string, Tally>): Record<string, Title> {
  const titles: Record<string, Title> = {}
  for (const [id, field, least] of RECORDS) {
    const best = Math.max(...rank.map((p) => tally[p]![field]))
    if (best < least) continue
    // Bằng nhau thì ai chưa có danh hiệu được nhận.
    const holder = rank.find((p) => tally[p]![field] === best && !titles[p])
    if (holder) titles[holder] = { id, value: best }
  }
  rank.forEach((p, i) => {
    titles[p] ??= { id: i === 0 ? 'last' : i === rank.length - 1 ? 'early' : 'tourist', value: 0 }
  })
  return titles
}
