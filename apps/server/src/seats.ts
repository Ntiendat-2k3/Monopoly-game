import type { GamePhase } from '@benden/protocol'

/** Số ghế tối đa của một phòng. */
export const MAX_SEATS = 4

export type JoinDecision =
  | { kind: 'new' }
  | { kind: 'seat'; seat: string }
  | { kind: 'reject'; reason: 'no-seat' | 'seat-taken' | 'room-full' }

/**
 * Một tài khoản vào phòng thì được gì (BR-CN11-02):
 * - đã có ghế: ghế đang kết nối thì `seat-taken`, không thì trả lại ghế đó;
 * - chưa có ghế: phòng không còn ở phòng chờ thì `no-seat` (BR-CN20-03), đủ 4 ghế thì `room-full`, còn lại ghế mới.
 * Tên hiển thị không tham gia: link mời và tên không cấp quyền (BR-CN11-01, BR-CN11-03).
 */
export function decideJoin(input: {
  phase: GamePhase
  /** Ghế → tài khoản. */
  accounts: ReadonlyMap<string, string>
  /** Ghế đang có kết nối. */
  connected: ReadonlySet<string>
  seatCount: number
  uid: string
}): JoinDecision {
  const owned = [...input.accounts.entries()].find(([, uid]) => uid === input.uid)
  if (owned) {
    const [seat] = owned
    if (input.connected.has(seat)) return { kind: 'reject', reason: 'seat-taken' }
    return { kind: 'seat', seat }
  }
  if (input.phase !== 'lobby') return { kind: 'reject', reason: 'no-seat' }
  if (input.seatCount >= MAX_SEATS) return { kind: 'reject', reason: 'room-full' }
  return { kind: 'new' }
}
