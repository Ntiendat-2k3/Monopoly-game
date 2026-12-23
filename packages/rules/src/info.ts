import { BOARD, BUILD_COST, HOTEL_LEVEL, lotsIn, priceOf } from './board'
import { levelOf, type Levels } from './build'
import { FERRY_RENT, rentFactor, rentOf, type Owners } from './rent'

/** Việc tiền gần nhất người xem có thể gặp ở ô: mua, xây thêm một cấp, hay trả thuê. `after` âm là thiếu CR. */
export type TileDeal = { kind: 'buy' | 'build' | 'rent'; amount: number; after: number }

export type TileInfo = {
  /** Rỗng là chưa có chủ */
  owner: string
  price: number
  level: number
  mortgaged: boolean
  /** Thuê hiện tại; chưa có chủ thì là thuê khi chưa có nhà */
  rent: number
  /** Thuê sau khi xây thêm một cấp; null khi không nâng được */
  nextRent: number | null
  deal: TileDeal | null
}

/** Thông tin một ô mua được dưới mắt `me` (YC-30); ô khác trả null. */
export function tileInfo(input: {
  tile: number
  me: string
  credits: number
  owners: Owners
  levels: Levels
  mortgaged: Readonly<Record<string, boolean>>
  /** Vòng đang chơi; từ vòng 30 thuê gấp đôi (CN-24) */
  round?: number
}): TileInfo | null {
  const { tile: id, me, credits, owners, levels, round = 1 } = input
  const factor = rentFactor(round)
  const tile = BOARD[id]
  const price = priceOf(id)
  if (!tile || price === null) return null
  const owner = owners[String(id)] ?? ''
  const level = levelOf(levels, id)
  const mortgaged = !!input.mortgaged[String(id)]
  const base = (tile.kind === 'lot' ? tile.rent : FERRY_RENT[1]) * factor
  const rent = owner ? (rentOf(id, owners, levels, input.mortgaged, round)?.rent ?? 0) : base
  const nextRent = tile.kind === 'lot' && level < HOTEL_LEVEL && !mortgaged ? tile.houseRent[level]! * factor : null

  const deal = (kind: TileDeal['kind'], amount: number): TileDeal => ({ kind, amount, after: credits - amount })
  let next: TileDeal | null = null
  if (!owner) next = deal('buy', price)
  else if (owner !== me) next = rent > 0 ? deal('rent', rent) : null
  else if (tile.kind === 'lot' && level < HOTEL_LEVEL) {
    const district = lotsIn(tile.district)
    // Chưa đủ khu, hay khu có lô thế chấp thì chưa xây được (BR-09).
    if (district.every((t) => owners[String(t.id)] === me && !input.mortgaged[String(t.id)])) next = deal('build', BUILD_COST[tile.district])
  }
  return { owner, price, level, mortgaged, rent, nextRent, deal: next }
}
