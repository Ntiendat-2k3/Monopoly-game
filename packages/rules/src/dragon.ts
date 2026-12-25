/*
 * Rồng giữa hồ (CN-37): đầu ván và cứ 3 vòng thì phun nước tặng tiền cả bàn, càng về sau càng nhiều;
 * cứ 5 vòng thì quắp tiền của một người bất kỳ. Tính lúc sang vòng mới.
 */

/** Tặng mỗi người ở vòng 1. */
export const SPRAY_FIRST = 50
export const SPRAY_EVERY = 3
/** Từ vòng 3: tặng số vòng nhân chừng này, tới trần thì thôi. Không có trần thì 30% ván 4 người không dứt (mô phỏng 26-12-2026). */
export const SPRAY_PER_ROUND = 10
export const SPRAY_MAX = 100
export const SNATCH_EVERY = 5
export const SNATCH = 100

/** Mỗi người còn trong ván được bao nhiêu ở vòng này; 0 là rồng không phun. */
export function sprayAt(round: number): number {
  if (round === 1) return SPRAY_FIRST
  return round > 0 && round % SPRAY_EVERY === 0 ? Math.min(SPRAY_MAX, round * SPRAY_PER_ROUND) : 0
}

/** Rồng quắp ai ở vòng này, lấy bao nhiêu; người đó có ít hơn thì lấy phần đang có, không thành nợ. `random` trả số trong [0, 1). */
export function snatchAt(round: number, credits: Readonly<Record<string, number>>, random: () => number): { from: string; amount: number } | null {
  if (round <= 0 || round % SNATCH_EVERY !== 0) return null
  const seats = Object.keys(credits)
  const from = seats[Math.floor(random() * seats.length)]
  return from === undefined ? null : { from, amount: Math.min(SNATCH, credits[from]!) }
}
