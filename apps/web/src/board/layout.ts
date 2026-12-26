import { BOARD, type DistrictId, type Tile } from '@benden/rules'

/** Bàn 12 × 12: bốn góc 1,5 × 1,5, mỗi cạnh chín ô 1 × 1,5 (CN-26). Ô 00 ở góc dưới phải, đi theo chiều kim đồng hồ. */
const PER_SIDE = 10
const HALF_BOARD = 6
export const TILE_DEPTH = 1.5

export type TilePlacement = {
  x: number
  z: number
  /** Xoay quanh trục Y để +Z của ô hướng ra ngoài bàn */
  rotation: number
  /** Dọc theo cạnh bàn */
  width: number
  /** Từ mép trong ra mép ngoài */
  depth: number
}

export const isCorner = (id: number) => id % PER_SIDE === 0

const PLACES: readonly TilePlacement[] = BOARD.map(({ id }) => {
  const k = id % PER_SIDE
  const edge = HALF_BOARD - TILE_DEPTH / 2
  const along = k === 0 ? edge : HALF_BOARD - TILE_DEPTH - k + 0.5
  const size = { width: k === 0 ? TILE_DEPTH : 1, depth: TILE_DEPTH }
  switch (Math.floor(id / PER_SIDE)) {
    case 0: return { x: along, z: edge, rotation: 0, ...size }
    case 1: return { x: -edge, z: along, rotation: -Math.PI / 2, ...size }
    case 2: return { x: -along, z: -edge, rotation: Math.PI, ...size }
    default: return { x: edge, z: -along, rotation: Math.PI / 2, ...size }
  }
})

export const tilePlacement = (id: number): TilePlacement => PLACES[id]!

/** Điểm trên ô: `along` dọc theo cạnh bàn, `out` từ giữa ô ra mép ngoài. */
export function onTile(id: number, along: number, out: number): { x: number; z: number } {
  const p = tilePlacement(id)
  const c = Math.cos(p.rotation)
  const s = Math.sin(p.rotation)
  return { x: p.x + along * c + out * s, z: p.z - along * s + out * c }
}

/** Ô ở cạnh trái và cạnh trên: chữ in ngược lại để người ngồi trước bàn đọc được. */
export const isTurned = (id: number) => id > PER_SIDE && id < 3 * PER_SIDE && !isCorner(id)

/** Chỗ đứng của quân: phía ngoài ô. Đứng chung thì so le, chừa góc có huy hiệu của chủ. */
const TOKEN_OUT = 0.5
const SHARED = [[0.32, 0.52], [-0.2, 0.14], [0.24, 0.14], [0, 0.52]] as const
export function tokenPlacement(tile: number, slot = 0, count = 1): { x: number; z: number } {
  const [along, out] = count > 1 ? SHARED[slot % SHARED.length]! : [0, TOKEN_OUT]
  return onTile(tile, along, out)
}

export const DISTRICT_COLOR: Record<DistrictId, string> = {
  'xom-cuoi-thang': '#A0623A',
  'pho-an-vat': '#5CC3F2',
  'khu-cong-so': '#FF4B8B',
  'khu-song-ao': '#FF8A1F',
  'mien-tinh-truong': '#E23B3B',
  'lang-thi-phi': '#FFD02E',
  'khu-dai-gia': '#23A566',
  'dinh-xa-hoi': '#3B5BDB',
}

const INK = '#2B2350'
/** Màu chữ đọc được trên nền màu khu. */
export const DISTRICT_INK: Record<DistrictId, string> = {
  'xom-cuoi-thang': '#fff',
  'pho-an-vat': INK,
  'khu-cong-so': INK,
  'khu-song-ao': INK,
  'mien-tinh-truong': '#fff',
  'lang-thi-phi': INK,
  'khu-dai-gia': INK,
  'dinh-xa-hoi': '#fff',
}

export const DISTRICT_NAME: Record<DistrictId, string> = {
  'xom-cuoi-thang': 'Xóm Cuối Tháng',
  'pho-an-vat': 'Phố Ăn Vặt',
  'khu-cong-so': 'Khu Công Sở',
  'khu-song-ao': 'Khu Sống Ảo',
  'mien-tinh-truong': 'Miền Tình Trường',
  'lang-thi-phi': 'Làng Thị Phi',
  'khu-dai-gia': 'Khu Đại Gia',
  'dinh-xa-hoi': 'Đỉnh Xã Hội',
}

/** Dải màu khu ở mép trong của ô, chỗ đứng của nhà: chiều sâu trên bàn. */
export const STRIP_DEPTH = 0.46

/** Màu nhận ra một ô trong danh sách, thẻ đất: màu khu, hoặc màu riêng của bến xe, công ty. */
export function tileColor(tile: Tile): string {
  return tile.kind === 'lot' ? DISTRICT_COLOR[tile.district] : tile.kind === 'station' ? '#9C8FE0' : '#7CC4D8'
}
/** Tên nhóm và màu đầu thẻ của một ô. */
export function tileGroup(tile: Tile): { name: string; color: string; ink: string } {
  if (tile.kind === 'lot') return { name: DISTRICT_NAME[tile.district], color: DISTRICT_COLOR[tile.district], ink: DISTRICT_INK[tile.district] }
  if (tile.kind === 'station') return { name: 'Bến xe', color: '#D5CCF5', ink: INK }
  if (tile.kind === 'utility') return { name: 'Công ty', color: '#BFE3EE', ink: INK }
  if (tile.kind === 'event') return { name: 'Ô rút thẻ', color: '#FFE3A0', ink: INK }
  if (tile.kind === 'fee') return { name: 'Ô mất tiền', color: '#FBC7D5', ink: INK }
  return { name: 'Ô góc', color: '#FFD78A', ink: INK }
}

/** Giá trị `focus` nghĩa là phóng vào đĩa xúc xắc giữa bàn. */
export const DICE_SPOT = -1
/** Góc nhìn đặc biệt: hải đăng ở góc đảo, lúc ăn mừng cuối ván (CN-32). */
export const LIGHTHOUSE_SPOT = -2
/** Hạ thấp máy nhìn rồng trồi lên giữa hồ (CN-37). */
export const LAKE_SPOT = -3

export const OWNER_BADGE_RADIUS = 0.17
/** Huy hiệu của chủ ô: cạnh dòng giá, chỗ không có chữ, nhà hay quân. */
export function ownerBadgePlacement(id: number): { x: number; z: number } {
  const outside = BOARD[id]?.kind === 'lot' || isTurned(id)
  return onTile(id, -0.3, (outside ? 1 : -1) * (TILE_DEPTH / 2 - 0.24))
}
