import { BOARD, CLOUD_BASE, LOTUS_BASE, LOTUS_COUNT, type DistrictId, type Isle, type RiftTile, type SkyPower, type SkyTile, type Tile } from '@benden/rules'

/** Bàn 12 × 12: bốn góc 1,5 × 1,5, mỗi cạnh chín ô 1 × 1,5 (CN-26). Ô 00 ở góc dưới phải, đi theo chiều kim đồng hồ. */
export const PER_SIDE = 10
export const HALF_BOARD = 6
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
  /** Ô ở khúc cong của bàn chữ U là hình thang: bề rộng ở mép trong, mép ngoài; `width` là ở giữa ô (CN-42) */
  inner?: number
  outer?: number
  /** Mặt ô cao hơn mặt đảo bao nhiêu; chỉ ô sen mới có (CN-41) */
  y?: number
}
/** Một điểm trên bàn; `y` là độ cao mặt ô ở đó, bỏ trống là mặt đảo. */
export type Spot = { x: number; z: number; y?: number }

export const isCorner = (id: number) => id < BOARD.length && id % PER_SIDE === 0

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

/** Bàn chữ U của map Tết (CN-42): bán kính trong của đáy, tâm đáy, đầu hai cánh; đường trước đình nằm sau đầu cánh. */
export const BEND = 13.5 / Math.PI
export const BEND_Z = 5.2
export const TIP_Z = BEND_Z - 15
export const ROAD_Z = [TIP_Z - 4.1, TIP_Z - 0.4] as const
const ARM = BEND + TILE_DEPTH / 2
/** Ô 00–13 cánh phải đi xuống, 14–26 vòng đáy, 27–39 cánh trái đi lên. */
const RIGHT_END = 13
const LEFT_FROM = 27
const TET_PLACES: readonly TilePlacement[] = BOARD.map(({ id }) => {
  const size = { width: id % PER_SIDE === 0 ? TILE_DEPTH : 1, depth: TILE_DEPTH }
  // Mỗi cạnh cũ dài 10,5: một góc 1,5 và chín ô 1.
  const along = Math.floor(id / PER_SIDE) * 10.5 + (id % PER_SIDE === 0 ? TILE_DEPTH / 2 : TILE_DEPTH + (id % PER_SIDE) - 0.5)
  if (id <= RIGHT_END) return { x: ARM, z: TIP_Z + along, rotation: Math.PI / 2, ...size }
  if (id >= LEFT_FROM) return { x: -ARM, z: BEND_Z + 28.5 - along, rotation: -Math.PI / 2, ...size }
  const a = (along - 15) / BEND
  const wide = (r: number) => 2 * r * Math.tan(size.width / BEND / 2)
  return { x: ARM * Math.cos(a), z: BEND_Z + ARM * Math.sin(a), rotation: Math.PI / 2 - a, width: wide(ARM), depth: TILE_DEPTH, inner: wide(BEND), outer: wide(BEND + TILE_DEPTH) }
})

/**
 * Đảo đã vỡ bốn chưa; `rafts`: bộ hình không tách được đảo, tám ô mới là bè đậu ngoài mép (CN-39). `sky`: đảo đang bay, `part`: bốn góc
 * đã rời ra tới đâu, 0 tới 1 (CN-41). `tet`: bàn là chữ U trước đình (CN-42). `flood`: mảnh đang ngập, -1 là không. `Frame` ghi, riêng `part` thì cảnh đảo bay lên ghi.
 */
export const split = { on: false, rafts: false, sky: false, tet: false, part: 1, flood: -1 }
/** Hình của bàn: vuông, hay chữ U. Thứ gì tính sẵn vị trí ô thì dựng lại khi hình đổi. */
export type BoardShape = 'vuong' | 'u'
export const shapeKey = (isle: Isle): BoardShape => (isle === 'tet' ? 'u' : 'vuong')
const shapeNow = (): BoardShape => (split.tet ? 'u' : 'vuong')
/** Mỗi mảnh dạt ra chừng này theo cả hai chiều: khe rộng đúng hai ô. */
export const GAP = 1
/** Bốn mảnh theo chiều đi: ô 36–05, 06–15, 16–25, 26–35. */
const PIECES = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const
const RIFT_DEPTH = 1.45
const RIFT_WIDTH = 0.94
const RIFT_OUT = [HALF_BOARD - TILE_DEPTH / 2 + GAP, HALF_BOARD + RIFT_DEPTH / 2 + 0.05] as const

/** Ô khe thứ `k`: mỗi cạnh bàn hai ô, nằm giữa hai mảnh. */
function riftPlacement(k: number, rafts: boolean): TilePlacement {
  const rotation = [0, -Math.PI / 2, Math.PI, Math.PI / 2][k >> 1]!
  const along = k % 2 === 0 ? 0 : -1
  const out = RIFT_OUT[rafts ? 1 : 0]
  const c = Math.round(Math.cos(rotation))
  const s = Math.round(Math.sin(rotation))
  return { x: along * c + out * s, z: -along * s + out * c, rotation, width: RIFT_WIDTH, depth: RIFT_DEPTH }
}
const RIFT_PLACES = [false, true].map((rafts) => Array.from({ length: 8 }, (_, k) => riftPlacement(k, rafts)))
/** Tám bè của bộ hình cũ. */
export const RAFTS: readonly TilePlacement[] = RIFT_PLACES[1]!

/** Đảo bay (CN-41): bốn góc rời ra chừng này theo mỗi chiều, chừa chỗ cho ô mây ở hai bên. */
export const CORNER_DRIFT = 1.95
export const SKY_SIZE = 1.12
/** Vòng sen quanh ổ rồng: bán kính, độ cao. */
export const LOTUS_RING = 3.92
export const LOTUS_Y = 1.59
const [CLOUD_ALONG, CLOUD_OUT] = [5.4, 6.85]
const SKY_PLACES: readonly TilePlacement[] = [
  // Mỗi cạnh hai ô mây: ngay sau góc đầu cạnh, và ngay trước góc cuối cạnh.
  ...Array.from({ length: LOTUS_BASE - CLOUD_BASE }, (_, k): TilePlacement => {
    const rotation = [0, -Math.PI / 2, Math.PI, Math.PI / 2][k >> 1]!
    const along = k % 2 === 0 ? CLOUD_ALONG : -CLOUD_ALONG
    const [c, s] = [Math.round(Math.cos(rotation)), Math.round(Math.sin(rotation))]
    return { x: along * c + CLOUD_OUT * s, z: -along * s + CLOUD_OUT * c, rotation, width: SKY_SIZE, depth: SKY_SIZE }
  }),
  ...Array.from({ length: LOTUS_COUNT }, (_, i): TilePlacement => {
    const a = ((i + 0.5) / LOTUS_COUNT) * 2 * Math.PI
    return { x: Math.cos(a) * LOTUS_RING, z: Math.sin(a) * LOTUS_RING + 0.15, y: LOTUS_Y, rotation: Math.PI / 2 - a, width: SKY_SIZE, depth: SKY_SIZE }
  }),
]

/** Chỗ của ô trên đảo còn nguyên. Vật gắn liền với đảo dựng theo đây, bộ hình mới tự dời khi đảo vỡ. */
export const tilePlacement = (id: number, shape = shapeNow()): TilePlacement => (shape === 'u' ? TET_PLACES : PLACES)[id] ?? SKY_PLACES[id - CLOUD_BASE] ?? RIFT_PLACES[split.rafts ? 1 : 0]![id - BOARD.length]!

/** Bề rộng của ô ở chỗ cách giữa ô `out` về phía mép ngoài. */
export const widthAt = ({ width, depth, inner = width, outer = width }: TilePlacement, out: number) => inner + (outer - inner) * (out / depth + 0.5)

/** Đĩa xúc xắc nằm ở đâu: giữa bàn vuông, hay trên mặt trống giữa sân đình. */
const TET_DICE: Spot = { x: 0, z: -2.8 }
const MIDDLE: Spot = { x: 0, z: 0 }
export const diceSpot = (): Spot => (split.tet ? TET_DICE : MIDDLE)

/** Mảnh đang chở ô này đã dạt đi bao xa; ô khe thì đứng yên. */
export function shiftOf(id: number): readonly [number, number] {
  if (split.rafts || split.tet || id >= BOARD.length) return [0, 0]
  const far = split.on ? GAP : split.sky && isCorner(id) ? CORNER_DRIFT * split.part : 0
  if (far === 0) return [0, 0]
  const [x, z] = PIECES[Math.floor(((id + 4) % BOARD.length) / PER_SIDE)]!
  return [x * far, z * far]
}

/** Chỗ ô đang nằm thật. Quân, trộm, vali, camera theo đây. */
export function placeNow(id: number): TilePlacement {
  const p = tilePlacement(id)
  const [x, z] = shiftOf(id)
  return { ...p, x: p.x + x, z: p.z + z }
}

/** Điểm trên ô: `along` dọc theo cạnh bàn, `out` từ giữa ô ra mép ngoài. */
export const onTile = (id: number, along: number, out: number, shape = shapeNow()) => offset(tilePlacement(id, shape), along, out)
/** Như trên, ở chỗ ô đang nằm thật. */
export const onTileNow = (id: number, along: number, out: number) => offset(placeNow(id), along, out)
function offset(p: TilePlacement, along: number, out: number): Spot {
  const c = Math.cos(p.rotation)
  const s = Math.sin(p.rotation)
  return { x: p.x + along * c + out * s, z: p.z - along * s + out * c, ...(p.y && { y: p.y }) }
}

/** Ô ở cạnh trái và cạnh trên (bàn chữ U: cánh trái): chữ in ngược lại để người ngồi trước bàn đọc được. */
export const isTurned = (id: number, shape = shapeNow()) => !isCorner(id) && (shape === 'u' ? id >= LEFT_FROM && id < BOARD.length : id > PER_SIDE && id < 3 * PER_SIDE)

/** Chỗ đứng của quân: phía ngoài ô. Đứng chung thì so le, chừa góc có huy hiệu của chủ. */
const TOKEN_OUT = 0.5
const SHARED = [[0.32, 0.52], [-0.2, 0.14], [0.24, 0.14], [0, 0.52]] as const
/** Ô mây, ô sen vuông và nhỏ hơn: đứng gần giữa ô hơn. */
const ON_SKY = 0.62
export function tokenPlacement(tile: number, slot = 0, count = 1): Spot {
  const [along, out] = count > 1 ? SHARED[slot % SHARED.length]! : [0, TOKEN_OUT]
  const k = tile >= CLOUD_BASE ? ON_SKY : 1
  return onTileNow(tile, along * k, out * k)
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
/** Màu riêng của tám ô khe, theo thứ tự mã. */
export const RIFT_COLOR = ['#1FA39A', '#3B7DD8', '#D9940B', '#D8476E', '#E8672C', '#2E9E5B', '#4A66E0', '#7A4FD0'] as const

/** Màu riêng của ô mây và ô sen (CN-41). */
export const SKY_COLOR: Record<SkyPower, string> = {
  peach: '#F08A6B',
  lock: '#C9822B',
  bell: '#E9B949',
  wind: '#38A89D',
  rainbow: '#4C9BE8',
  thunder: '#E0A100',
  mirror: '#8C6BD8',
  pardon: '#E77FA6',
  star: '#F2B93B',
  comet: '#6EC3F0',
  eclipse: '#7A6BD0',
  ladder: '#38A89D',
}

/** Tên nhóm và màu đầu thẻ của một ô. */
export function tileGroup(tile: Tile | RiftTile | SkyTile): { name: string; color: string; ink: string } {
  if (tile.kind === 'lot') return { name: DISTRICT_NAME[tile.district], color: DISTRICT_COLOR[tile.district], ink: DISTRICT_INK[tile.district] }
  if (tile.kind === 'rift') return { name: 'Ô ở khe', color: RIFT_COLOR[tile.id - BOARD.length]!, ink: '#fff' }
  if (tile.kind === 'cloud' || tile.kind === 'lotus') return { name: tile.kind === 'cloud' ? 'Ô mây' : 'Vòng sen', color: SKY_COLOR[tile.power], ink: INK }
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
/** Đứng xa thấy cả đảo và rồng trên trời, lúc đảo chìm (CN-39). */
export const SINK_SPOT = -4
/** Đảo bay lên trời, và lúc trứng nở (CN-41): máy đi theo cảnh. */
export const LIFT_SPOT = -5
export const NEST_SPOT = -6

export const OWNER_BADGE_RADIUS = 0.17
/** Huy hiệu của chủ ô: cạnh dòng giá, chỗ không có chữ, nhà hay quân. */
export function ownerBadgePlacement(id: number): { x: number; z: number } {
  const outside = BOARD[id]?.kind === 'lot' || isTurned(id)
  return onTile(id, -0.3, (outside ? 1 : -1) * (TILE_DEPTH / 2 - 0.24))
}
