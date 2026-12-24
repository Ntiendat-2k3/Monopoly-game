import { BOARD, HOTEL_LEVEL, type DistrictId, type Tile } from '@benden/rules'
import { characterStyle } from '../characters'
import { ownerBadgePlacement, tilePlacement } from './layout'

/** Cấp công trình mỗi lô: 0 trống, 1–4 nhà, 5 khách sạn. */
export type Levels = Record<number, number>

/** Nhà con (cấp 1–4) và khách sạn cùng đứng trên dải màu, chừa tên và giá phía ngoài (YC-63). */
export const BUILDING_OFFSET = 0.31
/** Mẫu nhà con rộng 1,8: bốn nhà vừa bề ngang ô, giữa hai nhà có khe để đếm được. */
const HOUSE_SCALE = 0.095
const HOTEL_SCALE = 0.2
/** Khoảng cách hai nhà cạnh nhau, theo đơn vị của bàn. */
export const HOUSE_GAP = 0.225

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
    const p = tilePlacement(tile.id)
    const hotel = level === HOTEL_LEVEL
    return [
      {
        key: `${tile.id}:${hotel ? 'hotel' : 'houses'}`,
        tile: tile.id,
        district: tile.district,
        level,
        x: p.x + p.inX * BUILDING_OFFSET,
        z: p.z + p.inZ * BUILDING_OFFSET,
        yaw: Math.atan2(-p.inX, -p.inZ), // mặt tiền (+Z) quay ra ngoài bàn
        scale: hotel ? HOTEL_SCALE : HOUSE_SCALE,
      },
    ]
  })
}

/** Mẫu của các ô không phải lô (YC-36). */
export type TileModel = 'pha' | 'phong-bi' | 'nhan-luong' | 'mat-tin-hieu' | 'phi-ha-tang' | 'dieu-chuyen'

const TILE_MODEL: Record<Exclude<Tile['kind'], 'lot'>, TileModel> = {
  ferry: 'pha',
  event: 'phong-bi',
  salary: 'nhan-luong',
  signalLost: 'mat-tin-hieu',
  fee: 'phi-ha-tang',
  transfer: 'dieu-chuyen',
}

/** Nhỏ hơn khách sạn và lùi vào trong: ở góc bàn không chồng khách sạn ô bên, phía ngoài còn chỗ cho quân. */
const TILE_MODEL_SCALE = 0.24
const TILE_MODEL_OFFSET = 0.34
/** Phà Tây là Phà Đông lật gương (Q-19). */
const MIRRORED_TILE = 18

export type PlacedTileModel = {
  tile: number
  model: TileModel
  mirrored: boolean
  x: number
  z: number
  yaw: number
  scale: number
}

export function placeTileModels(): PlacedTileModel[] {
  return BOARD.flatMap((tile): PlacedTileModel[] => {
    if (tile.kind === 'lot') return []
    const p = tilePlacement(tile.id)
    return [
      {
        tile: tile.id,
        model: TILE_MODEL[tile.kind],
        mirrored: tile.id === MIRRORED_TILE,
        x: p.x + p.inX * TILE_MODEL_OFFSET,
        z: p.z + p.inZ * TILE_MODEL_OFFSET,
        yaw: Math.atan2(-p.inX, -p.inZ),
        scale: TILE_MODEL_SCALE,
      },
    ]
  })
}

export type OwnerMark = {
  tile: number
  character: string
  color: string
  x: number
  z: number
}

/** Huy hiệu mặt nhân vật cho mỗi ô có chủ (YC-64), vành theo màu nhân vật của chủ. */
export function ownerMarks(owners: Record<string, string>, players: Record<string, { character: string }>): OwnerMark[] {
  return Object.entries(owners).flatMap(([id, owner]): OwnerMark[] => {
    const player = players[owner]
    if (!player) return []
    const tile = Number(id)
    return [{ tile, character: player.character, color: characterStyle(player.character).color, ...ownerBadgePlacement(tile) }]
  })
}
