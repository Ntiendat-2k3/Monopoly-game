import { BOARD, type DistrictId } from '@benden/rules'

/** 24 ô xếp thành vòng vuông 7×7, mỗi cạnh 6 bước. Ô cạnh 1 đơn vị. */
const SIDE = 6
const HALF = SIDE / 2

export type TilePlacement = { x: number; z: number; /** hướng vào tâm bàn */ inX: number; inZ: number }

export function tilePlacement(id: number): TilePlacement {
  const side = Math.floor(id / SIDE)
  const k = id % SIDE
  switch (side) {
    case 0: return { x: HALF - k, z: HALF, inX: 0, inZ: -1 }
    case 1: return { x: -HALF, z: HALF - k, inX: 1, inZ: 0 }
    case 2: return { x: -HALF + k, z: -HALF, inX: 0, inZ: 1 }
    default: return { x: HALF, z: -HALF + k, inX: -1, inZ: 0 }
  }
}

/** Tâm nhãn ô: lùi ra phía ngoài, tránh dải nhà. */
export function labelAnchor(id: number): { x: number; z: number } {
  const p = tilePlacement(id)
  return { x: p.x - p.inX * 0.2, z: p.z - p.inZ * 0.2 }
}

/** Chỗ đứng của quân thứ `i` ở một ô: mỗi quân một góc, phía ngoài dải nhà. */
export function tokenPlacement(tile: number, i: number): { x: number; z: number } {
  const p = tilePlacement(tile)
  return { x: p.x + (i % 2 === 0 ? -1 : 1) * 0.16 - p.inX * 0.13, z: p.z + (i < 2 ? -1 : 1) * 0.16 - p.inZ * 0.13 }
}

export const DISTRICT_COLOR: Record<DistrictId, string> = {
  'cho-tin-hieu': '#FFB829',
  'pho-bi-danh': '#FF4B8B',
  'ben-cap': '#19C3D6',
  'khu-chuyen-tiep': '#8A74FF',
  'thuong-tang': '#7FA6FF',
}

/** Màu đậm hơn của khu, làm nền cho chữ trắng trong thẻ ô. */
export const DISTRICT_DEEP: Record<DistrictId, string> = {
  'cho-tin-hieu': '#A86400',
  'pho-bi-danh': '#C9246F',
  'ben-cap': '#0E7A9E',
  'khu-chuyen-tiep': '#5F57B5',
  'thuong-tang': '#3F63C4',
}

export const DISTRICT_NAME: Record<DistrictId, string> = {
  'cho-tin-hieu': 'Chợ tín hiệu',
  'pho-bi-danh': 'Phố bí danh',
  'ben-cap': 'Bến cáp',
  'khu-chuyen-tiep': 'Khu chuyển tiếp',
  'thuong-tang': 'Thượng tầng',
}

/** Dải màu khu ở phía trong ô, chỗ đứng của nhà. */
export const STRIP_OFFSET = 0.3

/** Giá trị `focus` nghĩa là phóng vào đĩa xúc xắc giữa bàn. */
export const DICE_SPOT = -1

export const TILE_COUNT = BOARD.length

/** Chữ trên ô chạy theo +X ở cạnh ngang, theo −Z ở cạnh dọc. */
export const isFlat = (id: number) => tilePlacement(id).inZ !== 0
/** Phía ngoài của ô nằm dưới chữ. */
export const outsideBelow = (id: number) => {
  const p = tilePlacement(id)
  return (isFlat(id) ? -p.inZ : -p.inX) > 0
}

export const OWNER_BADGE_RADIUS = 0.11
/** Lệch khỏi giữa ô, dọc theo cạnh bàn. */
const OWNER_BADGE_SIDE = 0.385

/** Huy hiệu của chủ lô: cạnh dòng giá, chỗ không có chữ, nhà hay quân. */
export function ownerBadgePlacement(id: number): { x: number; z: number } {
  const p = tilePlacement(id)
  // Cạnh dưới và phải: giá nằm sát mép ngoài. Cạnh trên và trái: giá nằm sát dải màu, chữ ngược chiều đi.
  const out = outsideBelow(id) ? 0.385 : 0.03
  const side = outsideBelow(id) ? OWNER_BADGE_SIDE : -OWNER_BADGE_SIDE
  return isFlat(id) ? { x: p.x + side, z: p.z - p.inZ * out } : { x: p.x - p.inX * out, z: p.z - side }
}
