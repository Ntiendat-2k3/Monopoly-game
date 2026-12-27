import type { GameSnapshot, LogReason, TurnStep } from '@benden/protocol'
import { advance, riftOf } from '@benden/rules'
import { isRide, rideMs } from './ride'

/** Thời gian diễn, mili giây (AC-06). */
/** Cốc úp xuống đĩa, xóc, rồi mở ra (CN-19/AC-06). Kết quả lộ ra khi cốc bắt đầu mở. */
export const COVER_MS = 320
export const SHAKE_END_MS = 3000
export const OPEN_MS = 500
/** Mở cốc xong còn để nhìn mặt xúc xắc một nhịp, rồi quân mới đi. */
export const DICE_MS = 3900
/** Lần xóc của người khác thì bỏ bớt chừng này cho cả bàn khỏi chờ; lượt mình vẫn xóc đủ (CN-28/AC-09). */
export const QUICK_MS = 1600
export const STEP_MS = 160
export const JUMP_MS = 400
/** Lá vừa chọn lật ra và nằm đó chừng này cho đọc xong, rồi việc trên lá mới diễn (CN-19/AC-15). */
export const CARD_MS = 3200
/** Giảm chuyển động: quân tới ngay, chỉ chờ tiếng lăn xong rồi mới phát tiếng thu thuê. */
const REDUCED_ARRIVAL_MS = 500
const WIN_DELAY_MS = 900

/** Quân đi `walk` lần lượt từng ô, rồi chuyển thẳng tới `jump` nếu bị đưa tới ô khác; `ride` là xe cảnh sát chở tới đó, `air` là đảo đã vỡ nên đi bằng trực thăng. */
export type Move = { player: string; from: number; walk: number[]; jump: number | null; ride?: true; air?: true }
/** `dice` null là quân đổi chỗ mà không xóc: vừa lật thẻ (chờ `wait` cho đọc lá), hay đi theo cai ngục. */
export type Roll = { dice: [number, number] | null; wait?: number; move: Move | null; /** Bỏ bớt bao nhiêu mili giây lúc xóc */ skip?: number }

/** Ở các bước này không ai tung: quân đổi chỗ là vì bị sóng đẩy, bị thổi hay đổi thuyền (CN-39). */
const STILL: ReadonlySet<TurnStep> = new Set<TurnStep>(['end', 'tribute', 'blow', 'swap'])

type Compared = 'same' | 'missed' | { roll: Roll | null }

function movePath(player: string, from: number, to: number, steps: number, broken: boolean): Move {
  const walk = Array.from({ length: steps }, (_, i) => advance(from, i + 1, broken).position)
  const end = walk[walk.length - 1]
  // Đi bộ tới Xoáy Nước rồi mới bị cuốn (CN-39).
  if (end !== undefined && end !== to && riftOf(end)?.power === 'whirl') return { player, from, walk, jump: to }
  return walk[walk.length - 1] === to ? { player, from, walk, jump: null } : { player, from, walk: [], jump: to }
}

/**
 * So hai ảnh chụp trạng thái liền nhau để biết vừa có gì (CN-19). Máy chủ tăng `stateVersion` một nấc mỗi lệnh:
 * nhảy hơn một nấc là đã lỡ (nối lại), không diễn lại.
 */
export function compare(prev: GameSnapshot | null, next: GameSnapshot): Compared {
  if (!prev) return 'missed'
  if (next.stateVersion === prev.stateVersion) return 'same'
  if (next.stateVersion !== prev.stateVersion + 1) return 'missed'
  // Lật thẻ, cưỡi rồng thì quân chuyển thẳng, đi theo cai ngục thì lên xe: không xóc.
  if (prev.turnStep === 'card' || prev.turnStep === 'arrest' || prev.turnStep === 'ride') {
    const drew = next.lastCard.seq !== prev.lastCard.seq
    const id = prev.turn
    const from = prev.players[id]?.position
    const to = next.players[id]?.position
    const move = from !== undefined && to !== undefined && from !== to ? { player: id, from, walk: [], jump: to, ...(prev.turnStep === 'arrest' && isRide(from, to) ? { ride: true as const, ...(next.broken && { air: true as const }) } : {}) } : null
    return { roll: drew || move ? { dice: null, wait: drew ? CARD_MS : 0, move } : null }
  }
  const [a, b] = next.lastRoll
  if (next.phase === 'lobby' || a === undefined || b === undefined) return { roll: null }

  let rolled = a !== prev.lastRoll[0] || b !== prev.lastRoll[1]
  // Ra đôi lần thứ ba: quân đứng yên, cai ngục tới.
  if (prev.turnStep === 'roll' && next.turnStep === 'arrest') rolled = true
  let move: Move | null = null
  for (const [id, p] of Object.entries(next.players)) {
    const q = prev.players[id]
    if (!q) continue
    // Ra đúng hai mặt cũ thì phải nhìn vào người tung: đã đi, thử thoát thêm một lần, hay có tổng chọn thứ tự.
    if (p.position !== q.position && id === prev.turn && !STILL.has(prev.turnStep)) {
      rolled = true
      move = movePath(id, q.position, p.position, a + b, next.broken)
    }
    if (p.signalTries > q.signalTries) rolled = true
    if ((p.orderRoll > 0 && p.orderRoll !== q.orderRoll) || (p.mustReroll && !q.mustReroll)) rolled = true
  }
  if (prev.phase === 'order' && next.phase === 'playing') rolled = true
  return { roll: rolled ? { dice: [a, b], move } : null }
}

export function arrivalMs(roll: Roll | null, reduced: boolean): number {
  if (!roll) return 0
  if (reduced) return roll.dice ? REDUCED_ARRIVAL_MS : (roll.wait ?? 0)
  return (roll.dice ? DICE_MS - (roll.skip ?? 0) : (roll.wait ?? 0)) + (roll.move ? roll.move.walk.length * STEP_MS + (roll.move.jump === null ? 0 : roll.move.ride ? rideMs(roll.move.from, roll.move.air) : JUMP_MS) : 0)
}

export type Sound = 'turn' | 'roll' | 'step' | 'siren' | 'chopper' | 'buy' | 'rent' | 'bankrupt' | 'win' | 'roar' | 'dive' | 'pearl' | 'wave' | 'sneak' | 'thunder' | 'cheer' | 'erupt' | 'splash' | 'slap' | 'haunt'
/** `at`: mili giây kể từ lúc nhận trạng thái; `ms`: kéo dài bao lâu, còi xe và tiếng xóc cần. */
export type Cue = { sound: Sound; at: number; ms?: number }

const LOG_SOUND: Partial<Record<LogReason, Sound>> = {
  buy: 'buy',
  takeover: 'buy',
  rent: 'rent',
  refuse: 'rent',
  bankrupt: 'bankrupt',
  surrender: 'bankrupt',
  removed: 'bankrupt',
}

/** Tiếng cần phát cho một lần đổi trạng thái (AC-05). */
export function cues(prev: GameSnapshot, next: GameSnapshot, roll: Roll | null, reduced: boolean): Cue[] {
  const list: Cue[] = []
  if (roll?.dice) {
    const skip = roll.skip ?? 0
    list.push({ sound: 'roll', at: 0, ms: SHAKE_END_MS - skip })
    if (!reduced) roll.move?.walk.forEach((_, i) => list.push({ sound: 'step', at: DICE_MS - skip + (i + 1) * STEP_MS }))
  }
  if (roll?.move?.ride && !reduced) {
    const ms = rideMs(roll.move.from, roll.move.air)
    list.push({ sound: 'siren', at: 0, ms }, ...(roll.move.air ? [{ sound: 'chopper' as const, at: 0, ms }] : []))
  }
  const arrival = arrivalMs(roll, reduced)
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const fresh = new Set(next.log.filter((e) => e.seq > seen).map((e) => LOG_SOUND[e.reason]))
  for (const sound of ['buy', 'rent', 'bankrupt'] as const) if (fresh.has(sound)) list.push({ sound, at: arrival })
  // Người bị loại không còn CR thì có thể không có dòng nhật ký.
  const out = Object.entries(next.players).some(([id, p]) => p.bankrupt && prev.players[id]?.bankrupt === false)
  if (out && !fresh.has('bankrupt')) list.push({ sound: 'bankrupt', at: arrival })
  if (next.phase === 'ended' && prev.phase !== 'ended') list.push({ sound: 'win', at: arrival + (out ? WIN_DELAY_MS : 0) })
  return list
}
