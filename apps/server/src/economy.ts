import type { GameSnapshot } from '@benden/protocol'
import { startsNewRound } from '@benden/rules'

/** Chỉ số cân bằng kinh tế của một ván (YC-35); chỉ ở máy chủ, nằm trong bản lưu. */
export type EconomyStats = {
  /** Ghi từ đầu ván; false là ván đang dở từ trước khi có chỉ số */
  fromStart: boolean
  /** Số lượt đã xong (BR-CN17-01) */
  turns: number
  /** Vòng đang chơi, đầu ván là 1 */
  round: number
  /** Vòng của mỗi lần có ô đổi sang chủ mới (BR-CN17-02); lấy hiệu hai số liền nhau là số vòng chờ */
  ownerChanges: number[]
  /** Tổng CR của người chưa phá sản: lúc bắt đầu, đầu mỗi vòng, và lúc kết thúc */
  money: number[]
  /** Lượt có người đầu tiên bị loại; 0 là chưa. `turns - firstOutTurn` là số lượt chờ tới hết ván */
  firstOutTurn: number
}

/** Chỉ số của phòng: ván đang chơi và các ván đã xong trước đó. */
export type EconomyLog = { current: EconomyStats | null; finished: EconomyStats[] }

function circulating(s: GameSnapshot): number {
  return Object.values(s.players).reduce((sum, p) => sum + (p.bankrupt ? 0 : p.credits), 0)
}

/** Cập nhật chỉ số từ hai bản lưu liền nhau. Chưa có bản trước hay chưa có chỉ số thì bắt đầu từ `next`. */
export function trackEconomy(stats: EconomyStats | null, prev: GameSnapshot | null, next: GameSnapshot): EconomyStats {
  if (!prev || !stats) return { fromStart: !prev, turns: 0, round: 1, ownerChanges: [], money: [circulating(next)], firstOutTurn: 0 }

  const out = { ...stats, ownerChanges: [...stats.ownerChanges], money: [...stats.money] }
  if (Object.entries(next.owners).some(([tile, owner]) => prev.owners[tile] !== owner)) out.ownerChanges.push(stats.round)
  if (stats.firstOutTurn === 0 && Object.values(next.players).some((p) => p.bankrupt)) out.firstOutTurn = stats.turns + 1

  const ended = next.phase === 'ended' && prev.phase !== 'ended'
  if (ended) {
    out.turns++
    out.money.push(circulating(next))
  } else if (next.turn !== prev.turn) {
    out.turns++
    // Xét theo thứ tự cũ: người vừa đi có thể đã bị loại khỏi thứ tự mới.
    if (startsNewRound(prev.order, prev.turn, next.turn)) {
      out.round++
      out.money.push(circulating(next))
    }
  }
  return out
}
