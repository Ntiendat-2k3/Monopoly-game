import { BOARD, HOTEL_LEVEL, buildCostOf, priceOf } from './board'
import { levelOf, type Levels } from './build'
import { STATION_RENT, UTILITY_RENT, rentFactor, rentOf, type Owners } from './rent'
import { takeOverPrice } from './takeover'

/** Việc tiền gần nhất người xem có thể gặp ở ô: mua, xây thêm một cấp, hay trả thuê. `after` âm là thiếu CR. */
export type TileDeal = { kind: 'buy' | 'build' | 'rent'; amount: number; after: number }

export type TileInfo = {
  /** Rỗng là chưa có chủ */
  owner: string
  price: number
  level: number
  /** Thuê hiện tại; chưa có chủ thì là thuê khi chưa có nhà. Công ty thì 0, xem `dice` */
  rent: number
  /** Công ty: thuê bằng chừng này lần điểm tung (đã nhân theo vòng); ô khác là 0 */
  dice: number
  /** Thuê sau khi thêm một cấp, hay chủ thêm một bến; null khi không tăng được */
  nextRent: number | null
  /** Giá người khác mua lại ô này; null khi không mua lại được (YC-70) */
  takeOver: number | null
  festival: boolean
  deal: TileDeal | null
}

/** Thông tin một ô mua được dưới mắt `me` (YC-30); ô khác trả null. */
export function tileInfo(input: {
  tile: number
  me: string
  credits: number
  owners: Owners
  levels: Levels
  round?: number
  festival?: number
}): TileInfo | null {
  const { tile: id, me, credits, owners, levels, round = 1, festival = -1 } = input
  const tile = BOARD[id]
  const price = priceOf(id)
  if (!tile || price === null) return null
  const factor = rentFactor(round)
  const owner = owners[String(id)] ?? ''
  const level = levelOf(levels, id)
  const open = festival === id
  // Ô chưa có chủ: tính như một người chỉ có ô này.
  const seen = owner ? owners : { [id]: '?' }
  const now = rentOf({ tile: id, owners: seen, levels, round, festival })!

  let nextRent: number | null = null
  if (tile.kind === 'lot' && level < HOTEL_LEVEL) nextRent = rentOf({ tile: id, owners: seen, levels: { ...levels, [id]: level + 1 }, round, festival })!.rent
  else if (tile.kind === 'station' && now.stations < STATION_RENT.length - 1) nextRent = Math.ceil(STATION_RENT[now.stations + 1]! * factor)

  const deal = (kind: TileDeal['kind'], amount: number): TileDeal => ({ kind, amount, after: credits - amount })
  let next: TileDeal | null = null
  if (!owner) next = deal('buy', price)
  else if (owner !== me) next = now.rent > 0 ? deal('rent', now.rent) : null
  else if (tile.kind === 'lot' && level < HOTEL_LEVEL) next = deal('build', buildCostOf(id))
  return {
    owner,
    price,
    level,
    rent: now.rent,
    dice: tile.kind === 'utility' ? (UTILITY_RENT[now.utilities] ?? 0) * factor : 0,
    nextRent,
    takeOver: owner && tile.kind === 'lot' && level < HOTEL_LEVEL ? takeOverPrice(id, level) : null,
    festival: open,
    deal: next,
  }
}
