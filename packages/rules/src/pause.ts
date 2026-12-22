/** Tạm dừng ván (CN-12): rỗng là đang chạy, `absent` là chờ người vắng, `saved` là cả nhóm lưu và tạm dừng. */
export type PauseReason = '' | 'absent' | 'saved'

/** Lý do tạm dừng sau khi danh sách ghế vắng đổi. `saved` chỉ hết khi có người bấm Chơi tiếp. */
export function pauseAfter(reason: PauseReason, absent: readonly string[]): PauseReason {
  if (reason === 'saved') return 'saved'
  return absent.length > 0 ? 'absent' : ''
}

/** Kết quả phiếu tính trên những người đang được bỏ phiếu; không còn ai thì huỷ (BR-CN12-02). */
export function voteResult(agreed: readonly string[], voters: readonly string[]): 'open' | 'passed' | 'cancelled' {
  if (voters.length === 0) return 'cancelled'
  return voters.every((id) => agreed.includes(id)) ? 'passed' : 'open'
}

/** Chỉ cho rời ván người đã vắng quá hạn và còn trong ván (YC-47, BR-06). */
export function canRemove(seat: { absent: boolean; bankrupt: boolean }):
  | { ok: true }
  | { ok: false; reason: 'not-absent' | 'bankrupt' } {
  if (seat.bankrupt) return { ok: false, reason: 'bankrupt' }
  return seat.absent ? { ok: true } : { ok: false, reason: 'not-absent' }
}
