import type { GameSnapshot, LogReason } from '@benden/protocol'
import { MAX_DOUBLES, SIGNAL_LOST_TILE, TRANSFER_TILE, advance } from '@benden/rules'
import { Quaternion, Vector3 } from 'three'
import { tokenPlacement } from './layout'

/** Thời gian diễn, mili giây (AC-06). */
export const DICE_MS = 800
export const STEP_MS = 160
export const JUMP_MS = 400
/** Giảm chuyển động: quân tới ngay, chỉ chờ tiếng lăn xong rồi mới phát tiếng thu thuê. */
const REDUCED_ARRIVAL_MS = 500
const WIN_DELAY_MS = 900

/** Quân đi `walk` lần lượt từng ô, rồi chuyển thẳng tới `jump` nếu bị đưa về ô 09. */
export type Move = { player: string; from: number; walk: number[]; jump: number | null }
export type Roll = { dice: [number, number]; move: Move | null }

type Compared = 'same' | 'missed' | { roll: Roll | null }

function movePath(player: string, from: number, to: number, steps: number, thirdDouble: boolean): Move {
  // Đôi lần thứ ba thì vào thẳng ô 09, không đi ô nào, kể cả khi số bước vừa khéo tới 09 hay 22.
  if (thirdDouble) return { player, from, walk: [], jump: to }
  const walk = Array.from({ length: steps }, (_, i) => advance(from, i + 1).position)
  const landing = walk[walk.length - 1]
  if (landing === to) return { player, from, walk, jump: null }
  // Đứng ô 22 rồi mới bị đưa về 09.
  if (landing === TRANSFER_TILE && to === SIGNAL_LOST_TILE) return { player, from, walk, jump: to }
  return { player, from, walk: [], jump: to }
}

/**
 * So hai ảnh chụp trạng thái liền nhau để biết vừa có gì (CN-19). Máy chủ tăng `stateVersion` một nấc mỗi lệnh:
 * nhảy hơn một nấc là đã lỡ (nối lại), không diễn lại.
 */
export function compare(prev: GameSnapshot | null, next: GameSnapshot): Compared {
  if (!prev) return 'missed'
  if (next.stateVersion === prev.stateVersion) return 'same'
  if (next.stateVersion !== prev.stateVersion + 1) return 'missed'
  const [a, b] = next.lastRoll
  if (next.phase === 'lobby' || a === undefined || b === undefined) return { roll: null }

  let rolled = a !== prev.lastRoll[0] || b !== prev.lastRoll[1]
  let move: Move | null = null
  for (const [id, p] of Object.entries(next.players)) {
    const q = prev.players[id]
    if (!q) continue
    // Ra đúng hai mặt cũ thì phải nhìn vào người tung: đã đi, thử thoát thêm một lần, hay có tổng chọn thứ tự.
    if (p.position !== q.position) {
      rolled = true
      move = movePath(id, q.position, p.position, a + b, a === b && p.signalLost && q.doubles === MAX_DOUBLES - 1)
    }
    if (p.signalTries > q.signalTries || (p.signalLost && !q.signalLost)) rolled = true
    if ((p.orderRoll > 0 && p.orderRoll !== q.orderRoll) || (p.mustReroll && !q.mustReroll)) rolled = true
  }
  if (prev.phase === 'order' && next.phase === 'playing') rolled = true
  return { roll: rolled ? { dice: [a, b], move } : null }
}

export function arrivalMs(roll: Roll | null, reduced: boolean): number {
  if (!roll) return 0
  if (reduced) return REDUCED_ARRIVAL_MS
  return DICE_MS + (roll.move ? roll.move.walk.length * STEP_MS + (roll.move.jump === null ? 0 : JUMP_MS) : 0)
}

export type Sound = 'roll' | 'step' | 'buy' | 'rent' | 'bankrupt' | 'win'
/** `at`: mili giây kể từ lúc nhận trạng thái. */
export type Cue = { sound: Sound; at: number }

const LOG_SOUND: Partial<Record<LogReason, Sound>> = {
  buy: 'buy',
  auction: 'buy',
  rent: 'rent',
  bankrupt: 'bankrupt',
  surrender: 'bankrupt',
  removed: 'bankrupt',
}

/** Tiếng cần phát cho một lần đổi trạng thái (AC-05). */
export function cues(prev: GameSnapshot, next: GameSnapshot, roll: Roll | null, reduced: boolean): Cue[] {
  const list: Cue[] = []
  if (roll) {
    list.push({ sound: 'roll', at: 0 })
    if (!reduced) roll.move?.walk.forEach((_, i) => list.push({ sound: 'step', at: DICE_MS + (i + 1) * STEP_MS }))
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

/** Đặt `target` vào chỗ của quân thứ `seat` sau `t` mili giây; trả true khi còn đang đi. */
export function placeMoving(target: Vector3, move: Move, seat: number, t: number): boolean {
  const walked = t - DICE_MS
  const k = Math.floor(walked / STEP_MS)
  const last = move.walk[move.walk.length - 1] ?? move.from
  const hop = (from: number, to: number, f: number, height: number) => {
    const a = tokenPlacement(from, seat)
    const b = tokenPlacement(to, seat)
    target.set(a.x + (b.x - a.x) * f, Math.sin(Math.PI * f) * height, a.z + (b.z - a.z) * f)
  }
  if (walked < 0) {
    hop(move.from, move.from, 0, 0)
    return true
  }
  if (k < move.walk.length) {
    hop(k === 0 ? move.from : move.walk[k - 1]!, move.walk[k]!, walked / STEP_MS - k, 0.16)
    return true
  }
  const jumped = (walked - move.walk.length * STEP_MS) / JUMP_MS
  if (move.jump !== null && jumped < 1) {
    hop(last, move.jump, jumped, 0.9)
    return true
  }
  hop(move.jump ?? last, move.jump ?? last, 0, 0)
  return false
}

/** Mặt xúc xắc nằm về phía nào của khối; hai mặt đối nhau cộng lại bằng 7. */
export const FACES: Readonly<Record<number, readonly [number, number, number]>> = {
  1: [0, 1, 0],
  2: [0, 0, 1],
  3: [1, 0, 0],
  4: [-1, 0, 0],
  5: [0, 0, -1],
  6: [0, -1, 0],
}

const UP = new Vector3(0, 1, 0)
const turn = new Quaternion()
const axis = new Vector3()

/** Hướng của xúc xắc khi đã dừng: mặt `value` ngửa lên, xoay lệch `yaw` cho tự nhiên. */
export function restingFace(target: Quaternion, value: number, yaw: number): Quaternion {
  target.setFromUnitVectors(axis.set(...FACES[value]!), UP)
  return target.premultiply(turn.setFromAxisAngle(UP, yaw))
}
