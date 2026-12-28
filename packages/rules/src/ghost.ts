import { BOARD, SIGNAL_LOST_TILE, TRANSFER_TILE, pathOf, type Isle } from './board'
import { liquidationValue, type Holdings } from './debt'

/*
 * Ma cháy túi (CN-40): người phá sản ở lại bàn làm ma, mỗi vòng dời tới một ô. Ai dừng ở ô đó hay ô sát bên thì rơi tiền cho người nghèo nhất.
 */

export const SCARE_TAKE = 20

/** `tile` -1 là chưa ám ô nào. */
export type Ghost = { id: string; tile: number }

/** Ở ô tù và ô Bị Tóm đã có cai ngục, ma không bén mảng. */
const guarded = (tile: number) => tile === SIGNAL_LOST_TILE || tile === TRANSFER_TILE

/** Ô ma đứng và hai ô liền kề trên đường đi (BR-CN40-02); đảo đã vỡ thì ô kề có thể là ô khe. */
export function hauntedTiles(tile: number, isle: Isle = ''): number[] {
  const path = pathOf(isle)
  const at = path.indexOf(tile)
  if (at < 0) return []
  return [-1, 0, 1].map((d) => path[(at + d + path.length) % path.length]!).filter((t) => !guarded(t))
}

/** Ma dời tới ô này được không: ô của bàn, không có cai ngục, không có ma nào đang đứng, kể cả chính mình (BR-CN40-03). */
export function canHaunt(tile: number, ghosts: readonly Ghost[]): boolean {
  return tile >= 0 && tile < BOARD.length && !guarded(tile) && !ghosts.some((g) => g.tile === tile)
}

/** Ma nào hù người dừng ở `tile`: ma đứng đúng ô được trước (BR-CN40-06); rỗng là không ai. */
export function ghostAt(tile: number, ghosts: readonly Ghost[], isle: Isle = ''): string {
  const near = ghosts.filter((g) => hauntedTiles(g.tile, isle).includes(tile))
  return (near.find((g) => g.tile === tile) ?? near[0])?.id ?? ''
}

/**
 * Người bị hù rơi bao nhiêu, cho ai (BR-CN40-04, -05). `credits` xếp theo thứ tự lượt, chỉ người còn trong ván.
 * `to` rỗng là chính người đó nghèo nhất, hay không còn đồng nào để rơi.
 */
export function scare(victim: string, credits: Readonly<Record<string, number>>, order: readonly string[], h: Holdings, round: number): { to: string; amount: number } {
  const worth = (id: string) => liquidationValue(id, credits[id]!, h.owners, h.levels, round)
  const least = Math.min(...order.map(worth))
  const amount = Math.min(SCARE_TAKE, credits[victim]!)
  if (worth(victim) === least || amount === 0) return { to: '', amount: 0 }
  return { to: order.find((id) => worth(id) === least)!, amount }
}

/** Tung một lần từ `position` thì mấy phần 36 là dừng trong vùng ám của ma đứng ở `tile`. */
export function hauntOdds(tile: number, position: number, isle: Isle = ''): number {
  const path = pathOf(isle)
  const from = path.indexOf(position)
  // Đang ở vòng sen (CN-41): không đi trên đường này.
  if (from < 0) return 0
  const zone = hauntedTiles(tile, isle)
  let ways = 0
  for (let sum = 2; sum <= 12; sum++) if (zone.includes(path[(from + sum) % path.length]!)) ways += 6 - Math.abs(sum - 7)
  return ways
}
