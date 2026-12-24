import { BOARD, HOTEL_LEVEL, buildCostOf, priceOf } from './board'
import { levelOf, type Levels } from './build'
import type { Owners } from './rent'

/** Tiền chủ đã bỏ ra ở ô: giá mua cộng phí xây mọi cấp. */
export function investedIn(tile: number, level: number): number {
  return (priceOf(tile) ?? 0) + buildCostOf(tile) * level
}

/** Giá mua lại: gấp đôi tiền chủ đã bỏ ra, không nhân theo vòng hay hội chợ (BR-CN27-01). */
export function takeOverPrice(tile: number, level: number): number {
  return 2 * investedIn(tile, level)
}

/** Giá mua lại nếu `player` được mua lại ô này; null khi không được hoặc không đủ CR (BR-CN27-02). */
export function canTakeOver(input: { tile: number; player: string; credits: number; owners: Owners; levels: Levels }): number | null {
  const { tile, owners } = input
  const owner = owners[String(tile)]
  const level = levelOf(input.levels, tile)
  if (BOARD[tile]?.kind !== 'lot' || !owner || owner === input.player || level >= HOTEL_LEVEL) return null
  const price = takeOverPrice(tile, level)
  return input.credits >= price ? price : null
}
