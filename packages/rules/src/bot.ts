import { BOARD } from './board'
import { checkMortgage, checkSell, type Holdings } from './debt'

/** Việc bot làm thay người vắng (BR-CN13-02): không mua, không trả giá, không xây, không giao dịch. */
export type BotMove =
  | { type: 'roll' | 'decline' | 'endTurn' | 'passBid' }
  | { type: 'mortgage' | 'sellBuilding'; tile: number }

/** Chỉ bật bot cho người đã vắng quá hạn, còn trong ván và chưa có bot (BR-CN13-01). */
export function canUseBot(seat: { absent: boolean; bankrupt: boolean; bot: boolean }):
  | { ok: true }
  | { ok: false; reason: 'bankrupt' | 'not-absent' | 'already-bot' } {
  if (seat.bankrupt) return { ok: false, reason: 'bankrupt' }
  if (!seat.absent) return { ok: false, reason: 'not-absent' }
  return seat.bot ? { ok: false, reason: 'already-bot' } : { ok: true }
}

/** Món rẻ nhất một mình đủ bù phần thiếu; không món nào đủ thì món nhiều tiền nhất (BR-CN13-03). */
function leastEnough<T extends { value: number }>(items: readonly T[], shortfall: number): T | undefined {
  const sorted = [...items].sort((a, b) => a.value - b.value)
  return sorted.find((i) => i.value >= shortfall) ?? sorted.at(-1)
}

/** Một bước trả nợ: thế chấp trước vì chuộc lại được, hết cách mới bán công trình. */
function raiseCash(seat: string, shortfall: number, h: Holdings): BotMove | null {
  const mortgages: { tile: number; value: number }[] = []
  const sales: { tile: number; value: number }[] = []
  for (const { id } of BOARD) {
    const m = checkMortgage(id, seat, h.owners, h.levels, h.mortgaged)
    if (m.ok) mortgages.push({ tile: id, value: m.value })
    const s = checkSell(id, seat, h.owners, h.levels, h.bank)
    if (s.ok) sales.push({ tile: id, value: s.refund })
  }
  const mortgage = leastEnough(mortgages, shortfall)
  if (mortgage) return { type: 'mortgage', tile: mortgage.tile }
  const sale = leastEnough(sales, shortfall)
  return sale ? { type: 'sellBuilding', tile: sale.tile } : null
}

/** Việc kế tiếp của bot ở ghế `seat`; null là chưa phải làm gì. */
export function botMove(input: {
  seat: string
  turn: string
  step: 'roll' | 'buy' | 'auction' | 'end' | 'debt'
  /** Đang có đấu giá mà ghế này chưa gửi giá */
  bidding: boolean
  /** Nợ còn thiếu bao nhiêu CR */
  shortfall: number
  holdings: Holdings
}): BotMove | null {
  const { seat, step } = input
  if (step === 'auction') return input.bidding ? { type: 'passBid' } : null
  if (input.turn !== seat) return null
  switch (step) {
    case 'roll':
      return { type: 'roll' }
    case 'buy':
      return { type: 'decline' }
    case 'end':
      return { type: 'endTurn' }
    case 'debt':
      return raiseCash(seat, input.shortfall, input.holdings)
  }
}
