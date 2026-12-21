/** Bản đồ thử 24 ô của Bến Đèn (mục 2 thiết kế). Giá mua theo BR-CN03-01, thuê khi chưa có nhà theo BR-CN04-01; phí xây chưa có (Q-01). */

export type DistrictId = 'cho-tin-hieu' | 'pho-bi-danh' | 'ben-cap' | 'khu-chuyen-tiep' | 'thuong-tang'

export type Tile =
  | {
      id: number
      kind: 'lot'
      name: string
      district: DistrictId
      /** giá mua, CR (BR-CN03-01) */
      price: number
      /** thuê khi chưa có nhà, CR (BR-CN04-01) */
      rent: number
      /** thuê theo cấp 1 / 2 / 3 / 4 nhà / khách sạn, CR (BR-CN05-02) */
      houseRent: readonly [number, number, number, number, number]
    }
  | { id: number; kind: 'ferry'; name: string; price: number }
  | { id: number; kind: 'event'; name: string }
  | { id: number; kind: 'salary' | 'signalLost' | 'fee' | 'transfer'; name: string }

export const DISTRICTS: readonly DistrictId[] = [
  'cho-tin-hieu',
  'pho-bi-danh',
  'ben-cap',
  'khu-chuyen-tiep',
  'thuong-tang',
]

export const BOARD: readonly Tile[] = [
  { id: 0, kind: 'salary', name: 'Nhận lương' },
  { id: 1, kind: 'lot', name: 'Sạp Linh Kiện', district: 'cho-tin-hieu', price: 60, rent: 2, houseRent: [10, 30, 90, 160, 250] },
  { id: 2, kind: 'lot', name: 'Hẻm Ăng-ten', district: 'cho-tin-hieu', price: 60, rent: 4, houseRent: [20, 60, 180, 320, 450] },
  { id: 3, kind: 'event', name: 'Phong bì' },
  { id: 4, kind: 'lot', name: 'Chợ Đêm', district: 'cho-tin-hieu', price: 80, rent: 6, houseRent: [30, 90, 270, 400, 550] },
  { id: 5, kind: 'lot', name: 'Tiệm Mặt Nạ', district: 'pho-bi-danh', price: 100, rent: 6, houseRent: [30, 90, 270, 400, 550] },
  { id: 6, kind: 'ferry', name: 'Phà Đông', price: 200 },
  { id: 7, kind: 'lot', name: 'Ngõ Mực Tím', district: 'pho-bi-danh', price: 100, rent: 6, houseRent: [30, 90, 270, 400, 550] },
  { id: 8, kind: 'lot', name: 'Phòng Thư', district: 'pho-bi-danh', price: 120, rent: 8, houseRent: [40, 100, 300, 450, 600] },
  { id: 9, kind: 'signalLost', name: 'Mất tín hiệu' },
  { id: 10, kind: 'lot', name: 'Kho Dây', district: 'ben-cap', price: 140, rent: 10, houseRent: [50, 150, 450, 625, 750] },
  { id: 11, kind: 'lot', name: 'Cầu Quang', district: 'ben-cap', price: 140, rent: 10, houseRent: [50, 150, 450, 625, 750] },
  { id: 12, kind: 'event', name: 'Phong bì' },
  { id: 13, kind: 'lot', name: 'Xưởng Nổi', district: 'ben-cap', price: 160, rent: 12, houseRent: [60, 180, 500, 700, 900] },
  { id: 14, kind: 'lot', name: 'Trạm Sóng', district: 'khu-chuyen-tiep', price: 180, rent: 14, houseRent: [70, 200, 550, 750, 950] },
  { id: 15, kind: 'fee', name: 'Phí hạ tầng' },
  { id: 16, kind: 'lot', name: 'Đài Rơ-le', district: 'khu-chuyen-tiep', price: 180, rent: 14, houseRent: [70, 200, 550, 750, 950] },
  { id: 17, kind: 'lot', name: 'Mái Kính', district: 'khu-chuyen-tiep', price: 200, rent: 16, houseRent: [80, 220, 600, 800, 1000] },
  { id: 18, kind: 'ferry', name: 'Phà Tây', price: 200 },
  { id: 19, kind: 'lot', name: 'Vườn Trên Mây', district: 'thuong-tang', price: 220, rent: 18, houseRent: [90, 250, 700, 875, 1050] },
  { id: 20, kind: 'event', name: 'Phong bì' },
  { id: 21, kind: 'lot', name: 'Tháp Vọng', district: 'thuong-tang', price: 220, rent: 18, houseRent: [90, 250, 700, 875, 1050] },
  { id: 22, kind: 'transfer', name: 'Điều chuyển' },
  { id: 23, kind: 'lot', name: 'Bến Bình Minh', district: 'thuong-tang', price: 260, rent: 22, houseRent: [110, 330, 800, 975, 1150] },
]

/** Luật xây: tối đa 4 nhà mỗi lô, cấp 5 là khách sạn. Kho chung 32 nhà, 12 khách sạn. */
export const MAX_HOUSES_PER_LOT = 4
export const HOTEL_LEVEL = 5
export const BANK_HOUSES = 32
export const BANK_HOTELS = 12

/** Phí mỗi lần xây (nhà hay khách sạn) theo khu, CR (BR-CN05-01). */
export const BUILD_COST: Record<DistrictId, number> = {
  'cho-tin-hieu': 50,
  'pho-bi-danh': 50,
  'ben-cap': 100,
  'khu-chuyen-tiep': 100,
  'thuong-tang': 150,
}

export function lotsIn(district: DistrictId): Tile[] {
  return BOARD.filter((t) => t.kind === 'lot' && t.district === district)
}

export function advance(position: number, steps: number): { position: number; passedSalary: boolean } {
  const raw = position + steps
  return { position: raw % BOARD.length, passedSalary: raw >= BOARD.length }
}

/** Giá mua của ô; null với ô không bán (lương, sự kiện, Mất tín hiệu, phí, Điều chuyển). */
export function priceOf(tileId: number): number | null {
  const tile = BOARD[tileId]
  return tile && (tile.kind === 'lot' || tile.kind === 'ferry') ? tile.price : null
}

/** Mua ô theo giá niêm yết; không đủ CR thì không mua (BR-03: CR không âm). */
export function purchase(
  credits: number,
  tileId: number,
): { ok: true; credits: number; price: number } | { ok: false; reason: 'not-for-sale' | 'not-enough-credits' } {
  const price = priceOf(tileId)
  if (price === null) return { ok: false, reason: 'not-for-sale' }
  if (credits < price) return { ok: false, reason: 'not-enough-credits' }
  return { ok: true, credits: credits - price, price }
}
