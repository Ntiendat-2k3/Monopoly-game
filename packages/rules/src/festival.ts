import { BOARD } from './board'
import type { Owners } from './rent'

/** Hội chợ chỉ mở ở ô đất của mình (YC-76). */
export function canPickFestival(
  tile: number,
  player: string,
  owners: Owners,
): { ok: true } | { ok: false; reason: 'not-a-lot' | 'not-owner' } {
  if (BOARD[tile]?.kind !== 'lot') return { ok: false, reason: 'not-a-lot' }
  return owners[String(tile)] === player ? { ok: true } : { ok: false, reason: 'not-owner' }
}

/** Các ô người này mở hội chợ được, theo mã ô. */
export function festivalChoices(player: string, owners: Owners): number[] {
  return BOARD.filter((t) => canPickFestival(t.id, player, owners).ok).map((t) => t.id)
}

/** Hội chợ ở lại khi ô đổi chủ, hết khi ô về vô chủ (BR-CN26-04). */
export function festivalAfter(festival: number, owners: Owners): number {
  return owners[String(festival)] ? festival : -1
}
