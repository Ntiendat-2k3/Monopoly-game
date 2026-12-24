import { BOARD, HOTEL_LEVEL, buildCostOf } from './board'
import type { Owners } from './rent'

/** Mã ô (chuỗi) → cấp 1–5 (5 là khách sạn); thiếu khoá là cấp 0. */
export type Levels = Readonly<Record<string, number>>

export type BuildReason = 'not-standing' | 'not-a-lot' | 'not-owner' | 'max-level' | 'not-enough-credits'

export const levelOf = (levels: Levels, tileId: number) => levels[String(tileId)] ?? 0

/** Mỗi lần dừng lại ở ô của mình xây được tối đa chừng này cấp (YC-69). */
export const MAX_BUILD_PER_VISIT = 2

/** Xây thêm `add` cấp ở ô đất đang đứng (BR-CN05-L1). Trả cấp mới và phí. */
export function checkBuild(input: {
  tile: number
  /** Số cấp xây thêm, 1 hoặc 2 */
  add: number
  position: number
  player: string
  credits: number
  owners: Owners
  levels: Levels
}): { ok: true; cost: number; level: number } | { ok: false; reason: BuildReason } {
  const { tile, add, player, credits } = input
  if (tile !== input.position) return { ok: false, reason: 'not-standing' }
  if (BOARD[tile]?.kind !== 'lot') return { ok: false, reason: 'not-a-lot' }
  if (input.owners[String(tile)] !== player) return { ok: false, reason: 'not-owner' }
  const level = levelOf(input.levels, tile) + add
  if (level > HOTEL_LEVEL) return { ok: false, reason: 'max-level' }
  const cost = buildCostOf(tile) * add
  if (credits < cost) return { ok: false, reason: 'not-enough-credits' }
  return { ok: true, cost, level }
}
