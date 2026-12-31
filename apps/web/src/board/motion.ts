import type { GameSnapshot, LogReason, PlayerSnapshot, TurnStep } from '@benden/protocol'
import { BOARD, LOTUS_BASE, LOTUS_COUNT, SKY_TILES, WIND_STEPS, advance, riftOf, skyOf, stepsTo, type Isle } from '@benden/rules'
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
/** Trên trời đĩa hiện nhờ phía trên ổ rồng (CN-41): không quân nào đi thì còn nằm lại chừng này cho đọc kịp số. */
const LINGER_MS = 1200
export const STEP_MS = 160
/** Map Tết (CN-42): từ ô 39 đi qua đường trước đình sang ô 00. */
export const CROSS_MS = 2400
export const JUMP_MS = 400
/** Lá vừa chọn lật ra và nằm đó chừng này cho đọc xong, rồi việc trên lá mới diễn (CN-19/AC-15). */
export const CARD_MS = 3200
/** Giảm chuyển động: quân tới ngay, chỉ chờ tiếng lăn xong rồi mới phát tiếng thu thuê. */
const REDUCED_ARRIVAL_MS = 500
const WIN_DELAY_MS = 900

/** Quân đi `walk` lần lượt từng ô, rồi chuyển thẳng tới `jump` nếu bị đưa tới ô khác; `ride` là xe cảnh sát chở tới đó, `air` là đường quanh bàn không còn nên đi đường trời; `cross`: bước thứ mấy trong `walk` là chặng qua đường trước đình. */
export type Move = { player: string; from: number; walk: number[]; jump: number | null; ride?: true; air?: true; cross?: number }
/** `dice` null là quân đổi chỗ mà không xóc: vừa lật thẻ (chờ `wait` cho đọc lá), hay đi theo cai ngục. */
export type Roll = { dice: [number, number] | null; wait?: number; move: Move | null; /** Bỏ bớt bao nhiêu mili giây lúc xóc */ skip?: number }

/** Ở các bước này không ai tung: quân đổi chỗ là vì bị sóng đẩy, bị thổi, đổi thuyền (CN-39), hay bị Sao Băng kéo (CN-41). */
const STILL: ReadonlySet<TurnStep> = new Set<TurnStep>(['end', 'tribute', 'blow', 'swap', 'isle', 'lock', 'comet'])
/** Ở các bước này quân chuyển thẳng tới chỗ mới: lật thẻ, theo cai ngục, cưỡi rồng, lên xuống vòng sen. */
const DIRECT: ReadonlySet<TurnStep> = new Set<TurnStep>(['card', 'arrest', 'ride', 'ladder', 'climb'])

const MIRROR_TILE = SKY_TILES.find((t) => t.power === 'mirror')!.id

type Compared = 'same' | 'missed' | { roll: Roll | null }

function movePath(player: string, from: number, to: number, steps: number, isle: Isle): Move {
  const walk = Array.from({ length: steps }, (_, i) => advance(from, i + 1, isle).position)
  const end = walk[walk.length - 1]
  if (isle === 'tet' && end === to) {
    const cross = walk.findIndex((tile, i) => tile === 0 && (i === 0 ? from : walk[i - 1]) === BOARD.length - 1)
    if (cross >= 0) return { player, from, walk, jump: null, cross }
  }
  // Đi bộ tới Xoáy Nước rồi mới bị cuốn (CN-39), tới Gương Thần rồi mới soi sang ô khác (CN-41).
  if (end !== undefined && end !== to && (riftOf(end)?.power === 'whirl' || skyOf(end)?.power === 'mirror')) return { player, from, walk, jump: to }
  return walk[walk.length - 1] === to ? { player, from, walk, jump: null } : { player, from, walk: [], jump: to }
}

/** Đi trong vòng sen (CN-41): hết vòng hay ra đôi thì xuống lại bến vừa lên. */
function ringPath(player: string, q: PlayerSnapshot, p: PlayerSnapshot, double: boolean): Move {
  const down = p.ringFrom < 0
  const steps = down ? (double ? 0 : q.ringLeft) : q.ringLeft - p.ringLeft
  const walk = Array.from({ length: steps }, (_, i) => LOTUS_BASE + ((q.position - LOTUS_BASE + i + 1) % LOTUS_COUNT))
  return { player, from: q.position, walk, jump: down ? p.position : null }
}

/** Người vừa đi dừng ở đâu trước khi Gió Lành thổi cả bàn đi tiếp (CN-41). */
export function stoppedAt(prev: GameSnapshot, next: GameSnapshot, id: string): number {
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const at = next.players[id]!.position
  return next.log.some((e) => e.seq > seen && e.reason === 'wind' && e.from === id) ? advance(at, -WIND_STEPS, 'sky').position : at
}

/**
 * So hai ảnh chụp trạng thái liền nhau để biết vừa có gì (CN-19). Máy chủ tăng `stateVersion` một nấc mỗi lệnh:
 * nhảy hơn một nấc là đã lỡ (nối lại), không diễn lại.
 */
export function compare(prev: GameSnapshot | null, next: GameSnapshot): Compared {
  if (!prev) return 'missed'
  if (next.stateVersion === prev.stateVersion) return 'same'
  if (next.stateVersion !== prev.stateVersion + 1) return 'missed'
  if (prev.turnStep === 'steer') return { roll: steered(prev, next) }
  if (DIRECT.has(prev.turnStep)) {
    const drew = next.lastCard.seq !== prev.lastCard.seq
    const id = prev.turn
    const from = prev.players[id]?.position
    const to = next.players[id] && stoppedAt(prev, next, id)
    const move = from !== undefined && to !== undefined && from !== to ? { player: id, from, walk: [], jump: to, ...(prev.turnStep === 'arrest' && isRide(from, to) ? { ride: true as const, ...(next.isle && { air: true as const }) } : {}) } : null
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
      move = q.ringFrom >= 0 ? ringPath(id, q, p, a === b) : movePath(id, q.position, stoppedAt(prev, next, id), a + b, next.isle)
    }
    if (p.signalTries > q.signalTries) rolled = true
    if ((p.orderRoll > 0 && p.orderRoll !== q.orderRoll) || (p.mustReroll && !q.mustReroll)) rolled = true
  }
  if (prev.phase === 'order' && next.phase === 'playing') rolled = true
  return { roll: rolled ? { dice: [a, b], move } : null }
}

/** Cầu Vồng (CN-41): không xóc, đi bộ đúng số ô vừa chọn. */
function steered(prev: GameSnapshot, next: GameSnapshot): Roll | null {
  const id = prev.turn
  const [q, p] = [prev.players[id], next.players[id]]
  if (!q || !p || (p.position === q.position && p.ringLeft === q.ringLeft)) return null
  if (q.ringFrom >= 0) return { dice: null, wait: 0, move: ringPath(id, q, p, false) }
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const to = stoppedAt(prev, next, id)
  const stop = next.log.some((e) => e.seq > seen && e.reason === 'mirror') ? MIRROR_TILE : to
  return { dice: null, wait: 0, move: movePath(id, q.position, to, stepsTo(q.position, stop, next.isle), next.isle) }
}

/** Đi xong `steps` bước đầu thì hết bao lâu. */
export const walkMs = ({ cross }: Move, steps: number): number => steps * STEP_MS + (cross !== undefined && steps > cross ? CROSS_MS - STEP_MS : 0)

/** Quân đi hết bao lâu, tính từ lúc rời ô. */
const travelMs = ({ move }: Roll): number =>
  move ? walkMs(move, move.walk.length) + (move.jump === null ? 0 : move.ride ? rideMs(move.from, move.air) : JUMP_MS) : 0

/** Trên trời xúc xắc nằm lại tới khi quân đi xong rồi mới ẩn; mili giây kể từ `Playing.start`. */
export const lingerMs = (roll: Roll): number => DICE_MS + Math.max(LINGER_MS, travelMs(roll))

export function arrivalMs(roll: Roll | null, reduced: boolean): number {
  if (!roll) return 0
  if (reduced) return roll.dice ? REDUCED_ARRIVAL_MS : (roll.wait ?? 0)
  return (roll.dice ? DICE_MS - (roll.skip ?? 0) : (roll.wait ?? 0)) + travelMs(roll)
}

export type Sound = 'turn' | 'roll' | 'step' | 'siren' | 'chopper' | 'buy' | 'rent' | 'bankrupt' | 'win' | 'roar' | 'dive' | 'pearl' | 'wave' | 'sneak' | 'thunder' | 'cheer' | 'erupt' | 'splash' | 'slap' | 'haunt' | 'drum' | 'drums' | 'firework'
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
  }
  if (roll?.move && !reduced) {
    const { move } = roll
    const go = roll.dice ? DICE_MS - (roll.skip ?? 0) : (roll.wait ?? 0)
    move.walk.forEach((_, i) => list.push({ sound: 'step', at: go + walkMs(move, i + 1) }))
  }
  if (roll?.move?.ride && !reduced) {
    const ms = rideMs(roll.move.from, roll.move.air)
    list.push({ sound: 'siren', at: 0, ms }, ...(roll.move.air && next.isle !== 'sky' ? [{ sound: 'chopper' as const, at: 0, ms }] : []))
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
