import { BOARD, HOTEL_LEVEL, MAX_HOUSES_PER_LOT, type DistrictId, type Tile } from '@benden/rules'
import { characterStyle, type BadgeShape } from '../characters'
import { HOUSE_SLOT_WIDTH, STRIP_OFFSET, ownerBadgePlacement, ownerStripPlacement, tilePlacement } from './layout'

/** Cấp công trình mỗi lô: 0 trống, 1–4 nhà, 5 khách sạn. */
export type Levels = Record<number, number>

/** Đế mọi mẫu rộng 2,40; nhà chừa khe hở để đếm được từng căn (AC-04). */
const NODE_SCALE = (HOUSE_SLOT_WIDTH - 0.02) / 2.4
const HOTEL_SCALE = 0.34

export type PlacedBuilding = {
  /** Cố định cho một chỗ trên bàn: nhà cũ giữ nguyên khi xây thêm */
  key: string
  tile: number
  district: DistrictId
  kind: 'node' | 'hotel'
  x: number
  z: number
  yaw: number
  scale: number
}

/** Mọi công trình trên bàn theo cấp từng lô (YC-13): nhà lấp khe từ 0, cấp 5 chỉ còn một khách sạn. */
export function placeBuildings(levels: Levels): PlacedBuilding[] {
  return BOARD.flatMap((tile): PlacedBuilding[] => {
    const level = levels[tile.id] ?? 0
    if (tile.kind !== 'lot' || level < 1) return []
    const p = tilePlacement(tile.id)
    const base = {
      tile: tile.id,
      district: tile.district,
      x: p.x + p.inX * STRIP_OFFSET,
      z: p.z + p.inZ * STRIP_OFFSET,
      yaw: Math.atan2(-p.inX, -p.inZ), // mặt tiền (+Z) quay ra ngoài bàn
    }
    if (level >= HOTEL_LEVEL) return [{ ...base, key: `${tile.id}:hotel`, kind: 'hotel', scale: HOTEL_SCALE }]
    return Array.from({ length: Math.min(level, MAX_HOUSES_PER_LOT) }, (_, slot) => {
      const offset = (slot - (MAX_HOUSES_PER_LOT - 1) / 2) * HOUSE_SLOT_WIDTH
      return {
        ...base,
        key: `${tile.id}:${slot}`,
        kind: 'node' as const,
        scale: NODE_SCALE,
        x: base.x + (p.inZ !== 0 ? offset : 0),
        z: base.z + (p.inX !== 0 ? offset : 0),
      }
    })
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
