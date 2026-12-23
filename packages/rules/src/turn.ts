import { advance } from './board'

/** Tiền đầu ván, lương khi tới hoặc qua ô 00, số đôi liên tiếp tối đa, ô Mất tín hiệu (BR-CN02-01). */
export const START_CREDITS = 1500
/** Mỗi bậc đi sau được thêm chừng này CR đầu ván, để san lợi thế người đi trước (BR-CN02-04). */
export const LATER_SEAT_BONUS = 60
export const SALARY = 200
export const MAX_DOUBLES = 3
export const SIGNAL_LOST_TILE = 9
/** Ô Điều chuyển: đứng ở đây thì bị đưa tới ô 09 ở trạng thái Mất tín hiệu (BR-CN06-02). */
export const TRANSFER_TILE = 22

/** Hai mặt xúc xắc, mỗi mặt 1–6. Máy chủ tạo rồi truyền vào (BR-04). */
export type Dice = readonly [number, number]

/** Một người tổng cao nhất thì đi trước; nhiều người bằng nhau thì những người đó tung lại. */
export function resolveOrder(totals: Record<string, number>): { first: string } | { reroll: string[] } {
  const max = Math.max(...Object.values(totals))
  const top = Object.keys(totals).filter((id) => totals[id] === max)
  const [only, ...rest] = top
  return only !== undefined && rest.length === 0 ? { first: only } : { reroll: top }
}

/** Xoay danh sách ghế (theo thứ tự vào phòng) để người đi trước đứng đầu, giữ thứ tự vòng. */
export function turnOrder(seats: readonly string[], first: string): string[] {
  const i = seats.indexOf(first)
  if (i < 0) return [...seats]
  return [...seats.slice(i), ...seats.slice(0, i)]
}

/**
 * Quyền đi chuyển từ `from` sang `to` thì có sang vòng mới không: quay lại người đứng trước hay chính người đó (BR-CN17-01).
 * `order` là thứ tự trước khi chuyển, vì `from` có thể vừa bị loại.
 */
export function startsNewRound(order: readonly string[], from: string, to: string): boolean {
  return order.indexOf(to) <= order.indexOf(from)
}

/** Tiền đầu ván của người đứng thứ `index` trong thứ tự lượt; 0 là người đi trước. */
export function startCredits(index: number): number {
  return START_CREDITS + LATER_SEAT_BONUS * index
}

export type TurnRoll = {
  position: number
  credits: number
  doubles: number
  signalLost: boolean
  rollAgain: boolean
  passedSalary: boolean
  /** Chỉ có khi bị đưa vào ô 09: đứng ô Điều chuyển hay đôi lần thứ ba (CN-06). */
  reason?: 'transfer' | 'triple-double'
}

/** Một lần tung trong lượt: đi quân, nhận lương, đếm đôi; đôi lần thứ ba thì vào ô 09 (BR-CN02-03). */
export function takeRoll(p: { position: number; credits: number; doubles: number }, dice: Dice): TurnRoll {
  const isDouble = dice[0] === dice[1]
  const doubles = isDouble ? p.doubles + 1 : p.doubles
  if (isDouble && doubles >= MAX_DOUBLES) {
    return { position: SIGNAL_LOST_TILE, credits: p.credits, doubles, signalLost: true, rollAgain: false, passedSalary: false, reason: 'triple-double' }
  }
  const moved = advance(p.position, dice[0] + dice[1])
  if (moved.position === TRANSFER_TILE) {
    // Vào Mất tín hiệu thì hết lượt dù vừa ra đôi; từ 22 về 09 không qua ô 00 nên không lương (BR-CN06-02).
    const credits = p.credits + (moved.passedSalary ? SALARY : 0)
    return { position: SIGNAL_LOST_TILE, credits, doubles, signalLost: true, rollAgain: false, passedSalary: moved.passedSalary, reason: 'transfer' }
  }
  return {
    position: moved.position,
    credits: p.credits + (moved.passedSalary ? SALARY : 0),
    doubles,
    signalLost: false,
    rollAgain: isDouble,
    passedSalary: moved.passedSalary,
  }
}
