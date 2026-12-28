import { advance, type Isle } from './board'
import { payRent } from './rent'
import { SALARY, type Dice } from './turn'

/** Phí ra khỏi Mất tín hiệu và số lần thử tung đôi tối đa (BR-CN06-01). */
export const SIGNAL_FEE = 50
export const MAX_SIGNAL_TRIES = 3
/** Mỗi lần không chịu đi theo cai ngục (YC-88). */
export const REFUSE_FINE = 50

/** Trả phí để ra, trước khi tung (BR-CN06-03). */
export function payToLeave(credits: number): { ok: true; credits: number } | { ok: false; reason: 'not-enough-credits' } {
  if (credits < SIGNAL_FEE) return { ok: false, reason: 'not-enough-credits' }
  return { ok: true, credits: credits - SIGNAL_FEE }
}

/** Tiền mất khi không chịu đi; thiếu thì mất hết số đang có, không thành nợ (BR-CN06-M2). */
export function refuseFine(credits: number): number {
  return Math.min(REFUSE_FINE, credits)
}

export type SignalRoll = {
  /** Đã ra khỏi Mất tín hiệu ở lần tung này */
  released: boolean
  reason: 'double' | 'failed' | 'forced'
  position: number
  credits: number
  /** Số lần đã thử sau lần này (0 khi đã ra) */
  tries: number
  /** CR đã trả phí (lần trượt thứ ba); thiếu thì trả hết số đang có (BR-CN06-04) */
  paid: number
  passedSalary: boolean
}

/**
 * Một lần tung khi đang Mất tín hiệu (BR-CN06-03): ra đôi thì ra và đi; trượt lần 1, 2 thì ở lại;
 * trượt lần 3 thì trả phí và đi. Đã ra thì không tung tiếp, kể cả khi ra đôi.
 * Từ ô 10 tối đa 12 bước nên không bao giờ tới ô 30.
 */
export function rollWhileLost(p: { position: number; credits: number; tries: number }, dice: Dice, isle: Isle = ''): SignalRoll {
  const isDouble = dice[0] === dice[1]
  const tries = p.tries + 1
  if (!isDouble && tries < MAX_SIGNAL_TRIES) {
    return { released: false, reason: 'failed', position: p.position, credits: p.credits, tries, paid: 0, passedSalary: false }
  }
  const { credits: afterFee, paid } = isDouble ? { credits: p.credits, paid: 0 } : payRent(p.credits, SIGNAL_FEE)
  const moved = advance(p.position, dice[0] + dice[1], isle)
  const credits = afterFee + (moved.passedSalary ? SALARY : 0)
  return {
    released: true,
    reason: isDouble ? 'double' : 'forced',
    position: moved.position,
    credits,
    tries: 0,
    paid,
    passedSalary: moved.passedSalary,
  }
}
