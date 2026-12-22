import type { GamePhase } from '@benden/protocol'

/** Số ghế tối đa của một phòng. */
export const MAX_SEATS = 4

export type JoinDecision =
  | { kind: 'new' }
  | { kind: 'seat'; seat: string }
  | { kind: 'reject'; reason: 'no-seat' | 'room-full' }

/**
 * Một tài khoản vào phòng thì được gì (BR-CN11-02):
 * - đã có ghế: trả lại ghế đó, kể cả khi đang kết nối ở nơi khác (chuyển thiết bị, BR-CN12-05);
 * - chưa có ghế: phòng không còn ở phòng chờ thì `no-seat` (BR-CN20-03), đủ 4 ghế thì `room-full`, còn lại ghế mới.
 * Tên hiển thị không tham gia: link mời và tên không cấp quyền (BR-CN11-01, BR-CN11-03).
 */
export function decideJoin(input: {
  phase: GamePhase
  /** Ghế → tài khoản. */
  accounts: ReadonlyMap<string, string>
  seatCount: number
  uid: string
}): JoinDecision {
  const owned = [...input.accounts.entries()].find(([, uid]) => uid === input.uid)
  if (owned) return { kind: 'seat', seat: owned[0] }
  if (input.phase !== 'lobby') return { kind: 'reject', reason: 'no-seat' }
  if (input.seatCount >= MAX_SEATS) return { kind: 'reject', reason: 'room-full' }
  return { kind: 'new' }
}
