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
  return { x: p.x + (i % 2 === 0 ? -1 : 1) * 0.18 - p.inX * 0.15, z: p.z + (i < 2 ? -1 : 1) * 0.18 - p.inZ * 0.15 }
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

/** 4 khe nhà nằm trên dải phía trong ô (mục 7 ChuanBi-CongNghe.md). */
export const STRIP_OFFSET = 0.3

/** Giá trị `focus` nghĩa là phóng vào đĩa xúc xắc giữa bàn. */
export const DICE_SPOT = -1

export const TILE_COUNT = BOARD.length

/** Vạch và huy hiệu của chủ lô: sát mép ngoài ô (đối diện dải nhà), huy hiệu ở đầu vạch, chỗ quân không đứng tới. */
export const OWNER_STRIP_OFFSET = 0.455
export const OWNER_STRIP_LENGTH = 0.74
export const OWNER_BADGE_RADIUS = 0.095
const OWNER_BADGE_OFFSET = 0.4

export function ownerStripPlacement(id: number): { x: number; z: number; rotationY: number } {
  const p = tilePlacement(id)
  // cạnh trên/dưới (hướng vào tâm theo Z) thì vạch nằm theo X, còn lại xoay 90°
  const alongX = p.inZ !== 0
  const shift = -0.1
  return {
    x: p.x - p.inX * OWNER_STRIP_OFFSET + (alongX ? shift : 0),
    z: p.z - p.inZ * OWNER_STRIP_OFFSET + (alongX ? 0 : shift),
    rotationY: alongX ? 0 : Math.PI / 2,
  }
}

export function ownerBadgePlacement(id: number): { x: number; z: number } {
  const p = tilePlacement(id)
  const alongX = p.inZ !== 0
  return {
    x: p.x - p.inX * OWNER_BADGE_OFFSET + (alongX ? OWNER_BADGE_OFFSET : 0),
    z: p.z - p.inZ * OWNER_BADGE_OFFSET + (alongX ? 0 : OWNER_BADGE_OFFSET),
  }
}
