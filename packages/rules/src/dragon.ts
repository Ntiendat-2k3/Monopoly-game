/*
 * Rồng giữa hồ (CN-37, CN-38): đầu ván và cứ 3 vòng thì phun nước tặng tiền cả bàn, càng về sau càng nhiều;
 * cứ 5 vòng thì đòi cống. Tính lúc sang vòng mới.
 */

/** Tặng mỗi người ở vòng 1. */
export const SPRAY_FIRST = 50
export const SPRAY_EVERY = 3
/** Từ vòng 3: tặng số vòng nhân chừng này, tới trần thì thôi. Không có trần thì 30% ván 4 người không dứt;
 * trần 80 thì cộng cả các chuyện khác lúc sang vòng (CN-38) ván vẫn dài như trước (mô phỏng 26-12-2026). */
export const SPRAY_PER_ROUND = 10
export const SPRAY_MAX = 80

export const TRIBUTE_EVERY = 5
/** Phần đều của mỗi nhà (BR-CN38-01). */
export const TRIBUTE_SHARE = 50
export const TRIBUTE_CHOICES = [0, 50, 100] as const
export type TributeChoice = (typeof TRIBUTE_CHOICES)[number]

/** Cả bàn có chừng này để chọn, tính cả lúc rồng còn đang diễn; hết giờ thì góp phần đều. */
export const TRIBUTE_MS = 30_000

/** Mỗi người còn trong ván được bao nhiêu ở vòng này; 0 là rồng không phun. */
export function sprayAt(round: number): number {
  if (round === 1) return SPRAY_FIRST
  return round > 0 && round % SPRAY_EVERY === 0 ? Math.min(SPRAY_MAX, round * SPRAY_PER_ROUND) : 0
}

/** Những nhà phải góp ở vòng này; nhà không đủ một phần đều thì rồng tha. Dưới hai nhà thì thôi, không ai để mà nhìn nhau. */
export function tributeSeats(round: number, credits: Readonly<Record<string, number>>): string[] {
  if (round <= 0 || round % TRIBUTE_EVERY !== 0) return []
  const seats = Object.keys(credits).filter((id) => credits[id]! >= TRIBUTE_SHARE)
  return seats.length > 1 ? seats : []
}

export type TributeOutcome = {
  need: number
  total: number
  /** Mỗi nhà đã góp bao nhiêu, lật ra cho cả bàn xem */
  gave: Record<string, number>
  /** Mỗi nhà mất bao nhiêu; đủ cống thì là phần đã góp, thiếu thì chỉ người bị quắp mất */
  paid: Record<string, number>
  /** Người góp ít nhất, bị quắp cả phần cống; rỗng là đã đủ */
  victim: string
}

/**
 * Lật các phần góp (BR-CN38-02): đủ thì ai góp nấy trả; thiếu thì trả lại hết, rồng quắp đủ số cống của người góp ít nhất,
 * bằng nhau thì bốc một người, có ít hơn thì lấy phần đang có.
 */
export function settleTribute(choices: Readonly<Record<string, number>>, credits: Readonly<Record<string, number>>, random: () => number): TributeOutcome {
  const seats = Object.keys(choices)
  const gave = Object.fromEntries(seats.map((id) => [id, Math.min(choices[id]!, credits[id] ?? 0)]))
  const need = seats.length * TRIBUTE_SHARE
  const total = seats.reduce((n, id) => n + gave[id]!, 0)
  if (total >= need) return { need, total, gave, paid: gave, victim: '' }
  const least = Math.min(...seats.map((id) => gave[id]!))
  const last = seats.filter((id) => gave[id] === least)
  const victim = last[Math.floor(random() * last.length)] ?? ''
  return { need, total, gave, victim, paid: Object.fromEntries(seats.map((id) => [id, id === victim ? Math.min(need, credits[id] ?? 0) : 0])) }
}
