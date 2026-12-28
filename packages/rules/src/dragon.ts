import { rentFactor } from './rent'

/*
 * Rồng giữa hồ (CN-37, CN-38): đầu ván và cứ 5 vòng thì phun nước tặng tiền cả bàn; cứ 6 vòng thì đòi cống.
 * Tiền thuê nhân mấy thì rồng tặng nhân bấy nhiêu, nên lúc nào cũng cỡ một lượt trả thuê; đòi thì theo đúng mức tặng đó, ít hơn một chút.
 * Tính lúc sang vòng mới.
 */

/** Tặng mỗi người ở vòng 1 và lần kế tiếp, lúc cả bàn còn nhiều tiền. */
export const SPRAY_FIRST = 50
export const SPRAY_EVERY = 5
/** Từ vòng 10, trước khi nhân hệ số thuê. Mô phỏng 26-12-2026: ván dài gần như bản trước. */
export const SPRAY_GIFT = 100

export const TRIBUTE_EVERY = 6
/** Đòi mỗi nhà bằng chừng này phần của mức đang tặng (BR-CN38-01, YC-160). */
export const TRIBUTE_CUT = 0.8

/** Mức tặng mỗi nhà ở quãng này của ván, kể cả vòng rồng không phun. */
const giftNear = (round: number): number => (round < 2 * SPRAY_EVERY ? SPRAY_FIRST : SPRAY_GIFT * rentFactor(round))

/** Phần đều của mỗi nhà ở vòng này. */
export const tributeShare = (round: number): number => Math.round(TRIBUTE_CUT * giftNear(round))
/** Ăn ké, góp đủ phần, gánh thêm một phần. */
export const tributeChoices = (round: number): readonly number[] => [0, 1, 2].map((n) => n * tributeShare(round))

/** Cả bàn có chừng này để chọn, tính cả lúc rồng còn đang diễn; hết giờ thì góp phần đều. */
export const TRIBUTE_MS = 30_000

/** Mỗi người còn trong ván được bao nhiêu ở vòng này; 0 là rồng không phun. */
export function sprayAt(round: number): number {
  return round === 1 || (round > 0 && round % SPRAY_EVERY === 0) ? giftNear(round) : 0
}

/** Vòng kế tiếp rồng bay thưởng hay đòi cống. Tới vòng đòi cống mà không đủ hai nhà có tiền góp thì nó ở lại. */
export function nextFlight(round: number): number {
  let r = round + 1
  while (sprayAt(r) === 0 && r % TRIBUTE_EVERY !== 0) r++
  return r
}

/** Những nhà phải góp ở vòng này; nhà không đủ một phần đều thì rồng tha. Dưới hai nhà thì thôi, không ai để mà nhìn nhau. */
export function tributeSeats(round: number, credits: Readonly<Record<string, number>>): string[] {
  if (round <= 0 || round % TRIBUTE_EVERY !== 0) return []
  const seats = Object.keys(credits).filter((id) => credits[id]! >= tributeShare(round))
  return seats.length > 1 ? seats : []
}

export type TributeOutcome = {
  need: number
  total: number
  /** Mỗi nhà đã góp bao nhiêu, lật ra cho cả bàn xem */
  gave: Record<string, number>
  /** Mỗi nhà mất bao nhiêu; là phần đã góp, riêng người bị quắp thì là cả phần cống */
  paid: Record<string, number>
  /** Người góp ít nhất, bị quắp cả phần cống; rỗng là đã đủ */
  victim: string
}

/**
 * Lật các phần góp, `share` là phần đều của mỗi nhà (BR-CN38-02): ai góp bao nhiêu mất bấy nhiêu, đủ hay thiếu cũng vậy. Thiếu thì người góp ít nhất
 * phải trả đủ số cống thay cho phần đã góp (YC-163); bằng nhau thì bốc một người, có ít hơn thì lấy phần đang có.
 */
export function settleTribute(choices: Readonly<Record<string, number>>, credits: Readonly<Record<string, number>>, share: number, random: () => number): TributeOutcome {
  const seats = Object.keys(choices)
  const gave = Object.fromEntries(seats.map((id) => [id, Math.min(choices[id]!, credits[id] ?? 0)]))
  const need = seats.length * share
  const total = seats.reduce((n, id) => n + gave[id]!, 0)
  if (total >= need) return { need, total, gave, paid: gave, victim: '' }
  const least = Math.min(...seats.map((id) => gave[id]!))
  const last = seats.filter((id) => gave[id] === least)
  const victim = last[Math.floor(random() * last.length)] ?? ''
  return { need, total, gave, victim, paid: Object.fromEntries(seats.map((id) => [id, id === victim ? Math.min(need, credits[id] ?? 0) : gave[id]!])) }
}
