import { BOARD, HOTEL_LEVEL, type DistrictId } from '@benden/rules'
import { onTile, ownerBadgePlacement, tilePlacement } from './layout'

/** Cấp công trình mỗi lô: 0 trống, 1–4 nhà, 5 khách sạn. */
export type Levels = Record<number, number>

/** Nhà con (cấp 1–4) và khách sạn cùng đứng trên dải màu ở mép trong, chừa tên và giá phía ngoài (YC-63). */
const BUILDING_OUT = -0.47
/** Mẫu nhà con rộng 2,04: bốn nhà vừa bề ngang ô, giữa hai nhà có khe để đếm được. */
const HOUSE_SCALE = 0.1
const HOTEL_SCALE = 0.24
/** Khoảng cách hai nhà cạnh nhau, theo đơn vị của bàn. */
export const HOUSE_GAP = 0.228

/** Chỗ của nhà thứ `i` trong `count` nhà, dọc theo dải màu, tính từ giữa dải. */
export const houseShift = (i: number, count: number) => (i - (count - 1) / 2) * HOUSE_GAP

export type PlacedBuilding = {
  /** Dãy nhà con và khách sạn là hai vật khác nhau; thêm nhà thì vẫn là dãy đó */
  key: string
  tile: number
  district: DistrictId
  /** 1–4 là số nhà con, 5 là khách sạn */
  level: number
  x: number
  z: number
  yaw: number
  scale: number
}

/** Mọi công trình trên bàn (YC-63): mỗi ô một dãy 1–4 nhà con, hoặc một khách sạn. */
export function placeBuildings(levels: Levels): PlacedBuilding[] {
  return BOARD.flatMap((tile): PlacedBuilding[] => {
    const level = Math.min(levels[tile.id] ?? 0, HOTEL_LEVEL)
    if (tile.kind !== 'lot' || level < 1) return []
    const hotel = level === HOTEL_LEVEL
    return [
      {
        key: `${tile.id}:${hotel ? 'hotel' : 'houses'}`,
        tile: tile.id,
        district: tile.district,
        level,
        ...onTile(tile.id, 0, BUILDING_OUT),
        yaw: tilePlacement(tile.id).rotation, // mặt tiền (+Z) quay ra ngoài bàn
        scale: hotel ? HOTEL_SCALE : HOUSE_SCALE,
      },
    ]
  })
}

export type OwnerMark = { tile: number; character: string; x: number; z: number }

/** Huy hiệu mặt nhân vật cho mỗi ô có chủ (YC-64), vành theo màu nhân vật của chủ. */
export function ownerMarks(owners: Record<string, string>, players: Record<string, { character: string }>): OwnerMark[] {
  return Object.entries(owners).flatMap(([id, owner]): OwnerMark[] => {
    const player = players[owner]
    if (!player) return []
    const tile = Number(id)
    return [{ tile, character: player.character, ...ownerBadgePlacement(tile) }]
  })
}
