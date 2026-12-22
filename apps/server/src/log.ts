import type { LogEntry } from '@benden/protocol'
import { LogState, type GameState } from './state'

/** Số dòng nhật ký giữ lại (CN-15). */
export const LOG_LIMIT = 100

/** Thêm một dòng nhật ký, đánh số tiếp dòng cuối; quá giới hạn thì bỏ dòng cũ nhất (BR-08). */
export function addLog(state: GameState, entry: Omit<LogEntry, 'seq'>) {
  const last = state.log[state.log.length - 1]
  state.log.push(new LogState({ ...entry, seq: (last?.seq ?? 0) + 1 }))
  while (state.log.length > LOG_LIMIT) state.log.shift()
}
