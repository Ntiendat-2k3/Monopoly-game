/** Bàn 40 ô Cháy Túi (YC-67): tên, giá, thuê, phí xây theo bảng "Bàn 40 ô" của docs/wiki.md (BR-CN26-01). */

export const DISTRICTS = [
  'xom-cuoi-thang',
  'pho-an-vat',
  'khu-cong-so',
  'khu-song-ao',
  'mien-tinh-truong',
  'lang-thi-phi',
  'khu-dai-gia',
  'dinh-xa-hoi',
] as const
export type DistrictId = (typeof DISTRICTS)[number]

/** Hai bộ thẻ (YC-75). */
export type DeckId = 'hen-xui' | 'troi-oi'

export type LotTile = {
  id: number
  kind: 'lot'
  name: string
  /** Câu đùa của ô (YC-67) */
  joke: string
  district: DistrictId
  /** giá mua, CR */
  price: number
  /** thuê khi chưa có nhà, CR */
  rent: number
  /** thuê theo cấp 1 / 2 / 3 / 4 nhà / khách sạn, CR */
  houseRent: readonly [number, number, number, number, number]
}

export type Tile =
  | LotTile
  | { id: number; kind: 'station' | 'utility'; name: string; price: number }
  | { id: number; kind: 'event'; name: string; deck: DeckId }
  | { id: number; kind: 'fee'; name: string; amount: number }
  | { id: number; kind: 'salary' | 'signalLost' | 'festival' | 'transfer'; name: string }

/** Đảo Mất Sóng, Hội Chợ Quẩy, Bị Tóm. */
export const SIGNAL_LOST_TILE = 10
export const FESTIVAL_TILE = 20
export const TRANSFER_TILE = 30

type HouseRent = LotTile['houseRent']
const lot = (id: number, district: DistrictId, name: string, joke: string, price: number, rent: number, houseRent: HouseRent): Tile => ({
  id, kind: 'lot', name, joke, district, price, rent, houseRent,
})
const station = (id: number, name: string): Tile => ({ id, kind: 'station', name, price: 200 })
const utility = (id: number, name: string): Tile => ({ id, kind: 'utility', name, price: 150 })
const luck = (id: number): Tile => ({ id, kind: 'event', name: 'Hên Xui', deck: 'hen-xui' })
const oops = (id: number): Tile => ({ id, kind: 'event', name: 'Trời Ơi', deck: 'troi-oi' })

export const BOARD: readonly Tile[] = [
  { id: 0, kind: 'salary', name: 'Lãnh Lương' },
  lot(1, 'xom-cuoi-thang', 'Xóm Mì Gói', 'Đặc sản: mì không trứng', 60, 4, [20, 60, 135, 240, 340]),
  luck(2),
  lot(3, 'xom-cuoi-thang', 'Hẻm Hết Tiền', 'Đi vào thì nhớ mang lương', 60, 4, [20, 60, 135, 240, 340]),
  { id: 4, kind: 'fee', name: 'Phạt Nguội', amount: 100 },
  station(5, 'Bến Lỡ Chuyến'),
  lot(6, 'pho-an-vat', 'Ngõ Trà Đá', 'Một cốc ngồi ba tiếng', 100, 6, [30, 90, 205, 300, 415]),
  oops(7),
  lot(8, 'pho-an-vat', 'Chợ Trả Giá', 'Nói một trăm, trả ba chục', 100, 6, [30, 90, 205, 300, 415]),
  lot(9, 'pho-an-vat', 'Quán Bún Quát', 'Ngon, nhưng đừng hỏi thêm rau', 120, 8, [40, 100, 225, 340, 450]),
  { id: SIGNAL_LOST_TILE, kind: 'signalLost', name: 'Đảo Mất Sóng' },
  lot(11, 'khu-cong-so', 'Dốc Deadline', 'Càng leo càng gần hạn nộp', 140, 10, [50, 150, 340, 470, 565]),
  utility(12, 'Điện Chập Chờn'),
  lot(13, 'khu-cong-so', 'Tháp Họp Hoài', 'Họp để chốt lịch họp', 140, 10, [50, 150, 340, 470, 565]),
  lot(14, 'khu-cong-so', 'Phố Tan Ca', 'Năm giờ là không còn bóng người', 160, 12, [60, 180, 375, 525, 675]),
  station(15, 'Bến Nhồi Khách'),
  lot(16, 'khu-song-ao', 'Hồ Sống Ảo', 'Nước trong nhờ chỉnh màu', 180, 14, [70, 200, 415, 565, 715]),
  luck(17),
  lot(18, 'khu-song-ao', 'Đồi Check-in', 'Lên chụp xong là xuống', 180, 14, [70, 200, 415, 565, 715]),
  lot(19, 'khu-song-ao', 'Cầu Nghìn Like', 'Muốn qua cầu phải thả tim', 200, 16, [80, 220, 450, 600, 750]),
  { id: FESTIVAL_TILE, kind: 'festival', name: 'Hội Chợ Quẩy' },
  lot(21, 'mien-tinh-truong', 'Bến Ế', 'Thuyền ghé, người thì chưa', 220, 18, [90, 250, 525, 655, 790]),
  oops(22),
  lot(23, 'mien-tinh-truong', 'Vịnh Thả Thính', 'Câu cả ngày không dính', 220, 18, [90, 250, 525, 655, 790]),
  lot(24, 'mien-tinh-truong', 'Đèo Người Yêu Cũ', 'Đi qua cấm ngoái lại', 240, 20, [100, 300, 565, 695, 825]),
  station(25, 'Bến Dài Cổ'),
  lot(26, 'lang-thi-phi', 'Làng Drama', 'Ngày nào cũng có tập mới', 260, 22, [110, 330, 600, 730, 865]),
  lot(27, 'lang-thi-phi', 'Phố Bóc Phốt', 'Có ảnh chụp màn hình đầy đủ', 260, 22, [110, 330, 600, 730, 865]),
  utility(28, 'Nước Nhỏ Giọt'),
  lot(29, 'lang-thi-phi', 'Chung Cư Hóng Biến', 'Tường mỏng là một lợi thế', 280, 24, [120, 360, 640, 770, 900]),
  { id: TRANSFER_TILE, kind: 'transfer', name: 'Bị Tóm' },
  lot(31, 'khu-dai-gia', 'Đại Lộ Phông Bạt', 'Xe thuê, đồng hồ mượn', 300, 26, [130, 390, 675, 825, 955]),
  lot(32, 'khu-dai-gia', 'Biệt Thự Trả Góp', 'Còn 239 kỳ nữa là của mình', 300, 26, [130, 390, 675, 825, 955]),
  luck(33),
  lot(34, 'khu-dai-gia', 'Đảo Tổng Tài', 'Lạnh lùng, nhưng thu tiền rất nhiệt tình', 320, 28, [150, 450, 750, 900, 1050]),
  station(35, 'Bến Về Quê'),
  oops(36),
  lot(37, 'dinh-xa-hoi', 'Dinh Nóc Nhà', 'Nóc nói gì cũng đúng', 350, 35, [175, 500, 825, 975, 1125]),
  { id: 38, kind: 'fee', name: 'Mùa Cưới', amount: 50 },
  lot(39, 'dinh-xa-hoi', 'Lâu Đài Tỷ Phú Hụt', 'Còn thiếu đúng một tỷ', 400, 50, [200, 600, 1050, 1275, 1500]),
]

/** Tối đa 4 nhà mỗi ô, cấp 5 là khách sạn (YC-63). */
export const MAX_HOUSES_PER_LOT = 4
export const HOTEL_LEVEL = 5

/** Phí xây mỗi cấp theo khu, CR. */
export const BUILD_COST: Record<DistrictId, number> = {
  'xom-cuoi-thang': 50,
  'pho-an-vat': 50,
  'khu-cong-so': 100,
  'khu-song-ao': 100,
  'mien-tinh-truong': 150,
  'lang-thi-phi': 150,
  'khu-dai-gia': 200,
  'dinh-xa-hoi': 200,
}

export function lotsIn(district: DistrictId): LotTile[] {
  return BOARD.filter((t): t is LotTile => t.kind === 'lot' && t.district === district)
}

/** Đảo vỡ bốn (CN-39): sau mỗi ô này là một khe, mọc thêm hai ô. Mã ô cũ giữ nguyên, ô mới đánh số từ 40. */
export const RIFT_AFTER = [5, 15, 25, 35] as const
const WHOLE: readonly number[] = BOARD.map((t) => t.id)
const SPLIT: readonly number[] = WHOLE.flatMap((id) => {
  const gap = (RIFT_AFTER as readonly number[]).indexOf(id)
  return gap < 0 ? [id] : [id, BOARD.length + 2 * gap, BOARD.length + 2 * gap + 1]
})

/** Đảo bay thánh quang (CN-41): tám ô mây mang mã 48–55, trước và sau mỗi ô góc; vòng sen mười hai ô mã 56–67 đi riêng, không nằm trên đường này. */
export const CLOUD_BASE = 48
export const LOTUS_BASE = 56
const SKY: readonly number[] = [0, 1, 2, 3].flatMap((side) => {
  const corner = side * 10
  return [corner, CLOUD_BASE + 2 * side, ...WHOLE.slice(corner + 1, corner + 10), CLOUD_BASE + 2 * side + 1]
})

/** Hình của đảo: còn nguyên, vỡ bốn (CN-39), hay bay trên trời (CN-41). */
export type Isle = '' | 'broken' | 'sky' | 'tet'
const PATHS: Record<Isle, readonly number[]> = { '': WHOLE, broken: SPLIT, sky: SKY, tet: WHOLE }

/** Các ô theo thứ tự đi: 40 ô (map Tết cũng vậy), đảo vỡ hay đảo bay thì 48 ô. */
export const pathOf = (isle: Isle = ''): readonly number[] => PATHS[isle]

/** Đi `steps` ô, âm là lùi. Đi tới mà qua hay dừng ở ô 00 thì có lương. */
export function advance(position: number, steps: number, isle: Isle = ''): { position: number; passedSalary: boolean } {
  const path = pathOf(isle)
  const n = path.length
  const raw = path.indexOf(position) + steps
  return { position: path[((raw % n) + n) % n]!, passedSalary: raw >= n }
}

/** Đi tới bao nhiêu ô thì từ `from` tới `to`; cùng một ô là 0. */
export function stepsTo(from: number, to: number, isle: Isle = ''): number {
  const path = pathOf(isle)
  return (path.indexOf(to) - path.indexOf(from) + path.length) % path.length
}

/** Giá mua của ô; null với ô không bán (thẻ, mất tiền, bốn góc). */
export function priceOf(tileId: number): number | null {
  const tile = BOARD[tileId]
  return tile && 'price' in tile ? tile.price : null
}

/** Phí xây một cấp ở ô này; 0 với ô không xây được. */
export function buildCostOf(tileId: number): number {
  const tile = BOARD[tileId]
  return tile?.kind === 'lot' ? BUILD_COST[tile.district] : 0
}

/**
 * Mua ô theo giá niêm yết, kèm xây `build` cấp (0 hoặc 1) ở ô đất; tính một lần, thiếu CR cho cả hai
 * thì không làm gì (BR-CN03-L3, BR-03).
 */
export function purchase(
  credits: number,
  tileId: number,
  build: 0 | 1 = 0,
): { ok: true; credits: number; price: number; buildCost: number } | { ok: false; reason: 'not-for-sale' | 'not-a-lot' | 'not-enough-credits' } {
  const price = priceOf(tileId)
  if (price === null) return { ok: false, reason: 'not-for-sale' }
  if (build && BOARD[tileId]?.kind !== 'lot') return { ok: false, reason: 'not-a-lot' }
  const buildCost = build * buildCostOf(tileId)
  if (credits < price + buildCost) return { ok: false, reason: 'not-enough-credits' }
  return { ok: true, credits: credits - price - buildCost, price, buildCost }
}
