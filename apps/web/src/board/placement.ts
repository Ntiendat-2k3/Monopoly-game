import { BOARD, HOTEL_LEVEL, MAX_HOUSES_PER_LOT, type DistrictId } from '@benden/rules'
import { HOUSE_SLOT_WIDTH, STRIP_OFFSET, tilePlacement } from './layout'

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
