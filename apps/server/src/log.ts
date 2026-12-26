import type { LogEntry } from '@benden/protocol'
import { buildCostOf } from '@benden/rules'
import { LogState, type GameState } from './state'

/** Số dòng nhật ký giữ lại (CN-15). */
export const LOG_LIMIT = 100

/** Thêm một dòng nhật ký, đánh số tiếp dòng cuối; quá giới hạn thì bỏ dòng cũ nhất (BR-08). */
export function addLog(state: GameState, entry: Omit<LogEntry, 'seq'>) {
  tally(state, entry)
  const last = state.log[state.log.length - 1]
  state.log.push(new LogState({ ...entry, seq: (last?.seq ?? 0) + 1 }))
  while (state.log.length > LOG_LIMIT) state.log.shift()
}

/** Cộng số liệu cả ván cho màn kết thúc (CN-28): nhật ký chỉ giữ 100 dòng nên không đếm lại được từ đó. */
function tally(state: GameState, { from, to, amount, reason, tile }: Omit<LogEntry, 'seq'>) {
  const p = state.players.get(from)
  if (reason === 'catch') {
    const hunter = state.players.get(to)
    if (hunter) hunter.busted++
    return
  }
  if (reason === 'loan') {
    if (p) p.lent += amount
    const borrower = state.players.get(to)
    if (borrower) borrower.borrowed += amount
    return
  }
  if (!p) return
  if (reason === 'rent') {
    p.rentOut += amount
    const owner = state.players.get(to)
    if (owner) owner.rentIn += amount
  } else if (reason === 'build') p.built += amount / buildCostOf(tile)
  else if (reason === 'takeover') p.taken++
  else if (reason === 'gift') p.kind += amount
  else if (reason === 'tribute') p.given += amount
  else if (reason === 'transfer' || reason === 'triple-double' || reason === 'lost-card') p.jailed++
}
