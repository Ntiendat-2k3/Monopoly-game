import type { GameSnapshot } from '@benden/protocol'
import type { Act } from './board/acts'

// Kết quả chỉ lên màn hình khi việc trên bàn đã xong (CN-19, BR-CN19-03): cốc mở, lá lật, quân đứng lại, cảnh diễn tới lúc.

/**
 * Ván cho người chơi thấy trong lúc quân chưa tới nơi: đứng ở `held`, ván ngay trước lần tung. Cốc mở rồi (`open`) thì
 * thấy số vừa tung. Ai rớt mạng, tạm dừng, phiếu thì không phải kết quả của lần tung: luôn theo máy chủ.
 */
export function stagedOf(held: GameSnapshot, live: GameSnapshot, open: boolean): GameSnapshot {
  const players = Object.fromEntries(
    Object.entries(held.players).map(([id, p]) => {
      const now = live.players[id]
      return [id, now ? { ...p, connected: now.connected, absent: now.absent, bot: now.bot, idle: now.idle } : p]
    }),
  )
  return { ...held, players, lastRoll: open ? live.lastRoll : held.lastRoll, pause: live.pause, vote: live.vote }
}

/** Tiền đang hiện của từng ghế. */
export type Purse = Record<string, number>
export const purseOf = (s: GameSnapshot): Purse => Object.fromEntries(Object.entries(s.players).map(([id, p]) => [id, p.credits]))

/**
 * Tiền lúc cảnh đầu tiên bắt đầu. Đang chơi thì là tiền ngay trước đó. Vừa vào ván thì tiền bù cho người đi sau có luôn,
 * chỉ tiền của các cảnh là chưa.
 */
export function purseBefore(acts: Act[], prev: GameSnapshot, next: GameSnapshot): Purse {
  if (prev.phase === next.phase) return purseOf(prev)
  const now = purseOf(next)
  const zero: Purse = Object.fromEntries(Object.keys(now).map((id) => [id, 0]))
  const change = acts.reduce((was, act) => purseAfter(was, act, prev, next), zero)
  return Object.fromEntries(Object.entries(now).map(([id, credits]) => [id, credits - change[id]!]))
}

/** Tiền sau khi cảnh `act` diễn tới lúc chuyện xảy ra; tiền của các cảnh sau vẫn chưa đổi. */
export function purseAfter(purse: Purse, act: Act, prev: GameSnapshot, next: GameSnapshot): Purse {
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const reason = act.line.reason === 'thief' ? 'rob' : act.line.reason
  // Góp cống thiếu: người bị quắp và các nhà đã góp mất tiền trong cùng một cảnh.
  const reasons = reason === 'snatch' ? ['snatch', 'tribute'] : [reason]
  const after = { ...purse }
  for (const e of next.log) {
    if (e.seq <= seen || !reasons.includes(e.reason)) continue
    // Rồng tặng, giao thừa mừng cả bàn: một dòng nhật ký cho mọi nhà còn chơi.
    if (reason === 'spray' || reason === 'new-year') for (const id of Object.keys(after)) after[id]! += next.players[id]?.bankrupt ? 0 : e.amount
    if (e.from in after) after[e.from]! -= e.amount
    if (e.to in after) after[e.to]! += e.amount
  }
  return after
}
