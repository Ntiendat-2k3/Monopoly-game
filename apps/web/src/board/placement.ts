import { BOARD, HOTEL_LEVEL, type DistrictId, type Tile } from '@benden/rules'
import { characterStyle, type BadgeShape } from '../characters'
import { ownerBadgePlacement, ownerStripPlacement, tilePlacement } from './layout'

/** Cấp công trình mỗi lô: 0 trống, 1–4 nhà, 5 khách sạn. */
export type Levels = Record<number, number>

/** Đế mọi mẫu rộng 2,40: nhà gần kín bề ngang ô, chừa khe với ô bên. */
export const HOUSE_SCALE = 0.3
/** Lùi vào trong hơn dải màu một chút để chừa chỗ cho tên ô. */
export const HOUSE_OFFSET = 0.34

export type PlacedBuilding = {
  /** Ô và cấp: lên cấp là một nhà khác */
  key: string
  tile: number
  district: DistrictId
  /** 1–4 là nhà, 5 là khách sạn */
  level: number
  x: number
  z: number
  yaw: number
  scale: number
}

/** Mọi nhà trên bàn (YC-57): mỗi ô một nhà, dáng theo ô và theo cấp. */
export function placeBuildings(levels: Levels): PlacedBuilding[] {
  return BOARD.flatMap((tile): PlacedBuilding[] => {
    const level = Math.min(levels[tile.id] ?? 0, HOTEL_LEVEL)
    if (tile.kind !== 'lot' || level < 1) return []
    const p = tilePlacement(tile.id)
    return [
      {
        key: `${tile.id}:${level}`,
        tile: tile.id,
        district: tile.district,
        level,
        x: p.x + p.inX * HOUSE_OFFSET,
        z: p.z + p.inZ * HOUSE_OFFSET,
        yaw: Math.atan2(-p.inX, -p.inZ), // mặt tiền (+Z) quay ra ngoài bàn
        scale: HOUSE_SCALE,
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
  color: string
  shape: BadgeShape
  strip: ReturnType<typeof ownerStripPlacement>
  badge: ReturnType<typeof ownerBadgePlacement>
}

/** Vạch và huy hiệu cho mỗi ô có chủ (YC-44), hình và màu theo nhân vật của chủ. */
export function ownerMarks(owners: Record<string, string>, players: Record<string, { character: string }>): OwnerMark[] {
  return Object.entries(owners).flatMap(([id, owner]): OwnerMark[] => {
    const player = players[owner]
    if (!player) return []
    const { color, shape } = characterStyle(player.character)
    const tile = Number(id)
    return [{ tile, color, shape, strip: ownerStripPlacement(tile), badge: ownerBadgePlacement(tile) }]
  })
}
