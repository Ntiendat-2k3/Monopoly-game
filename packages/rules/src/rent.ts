import { BOARD, lotsIn } from './board'
import { levelOf, type Levels } from './build'

/** Thuê bến xe theo số bến cùng chủ (BR-CN04-L1). */
export const STATION_RENT = [0, 25, 50, 100, 200] as const
/** Thuê công ty: điểm tung nhân hệ số theo số công ty cùng chủ (YC-72). */
export const UTILITY_RENT = [0, 4, 10] as const

/** Hệ số thuê theo vòng, để ván không kéo quá dài (BR-CN24-L1). */
export const RENT_STEPS = [
  { round: 40, factor: 3 },
  { round: 30, factor: 2 },
  { round: 20, factor: 1.5 },
] as const

export function rentFactor(round: number): number {
  return RENT_STEPS.find((s) => round >= s.round)?.factor ?? 1
}

/** Mã ô (chuỗi) → mã ghế của chủ, như `GameSnapshot.owners`. */
export type Owners = Readonly<Record<string, string>>

export type Rent = {
  owner: string
  rent: number
  /** Đủ khu mà đất còn trống nên gấp đôi */
  doubled: boolean
  /** Đang có hội chợ nên gấp đôi */
  festival: boolean
  /** Số bến xe, số công ty của chủ; 0 nếu ô không phải loại đó */
  stations: number
  utilities: number
  /** Cấp lô lúc thu (0 với đất trống, bến xe, công ty) */
  level: number
}

export type RentInput = {
  tile: number
  owners: Owners
  levels?: Levels
  round?: number
  /** Tổng hai xúc xắc của lần tung gần nhất, cho thuê công ty (BR-CN26-02) */
  diceTotal?: number
  /** Ô đang có hội chợ, -1 là không có */
  festival?: number
}

/**
 * Thuê phải trả khi đứng ô này; null khi ô không bán hoặc vô chủ. Nhân lần lượt đủ khu, hội chợ,
 * hệ số theo vòng rồi làm tròn lên một lần (BR-CN26-03). Không biết ai đang đứng: bỏ qua ô của chính mình là việc của máy chủ.
 */
export function rentOf({ tile: id, owners, levels = {}, round = 1, diceTotal = 0, festival = -1 }: RentInput): Rent | null {
  const tile = BOARD[id]
  const owner = owners[String(id)]
  if (!tile || !owner) return null
  const total = (rent: number) => Math.ceil(rent * rentFactor(round))
  const none = { owner, doubled: false, festival: false, stations: 0, utilities: 0, level: 0 }
  if (tile.kind === 'station' || tile.kind === 'utility') {
    const count = BOARD.filter((t) => t.kind === tile.kind && owners[String(t.id)] === owner).length
    return tile.kind === 'station'
      ? { ...none, rent: total(STATION_RENT[count] ?? 0), stations: count }
      : { ...none, rent: total((UTILITY_RENT[count] ?? 0) * diceTotal), utilities: count }
  }
  if (tile.kind !== 'lot') return null
  const level = levelOf(levels, id)
  // Có nhà thì theo bảng thuê nhà, không gấp đôi vì đủ khu (BR-CN05-02).
  const doubled = level === 0 && lotsIn(tile.district).every((t) => owners[String(t.id)] === owner)
  const base = tile.houseRent[level - 1] ?? tile.rent
  const open = festival === id
  return { ...none, rent: total(base * (doubled ? 2 : 1) * (open ? 2 : 1)), doubled, festival: open, level }
}

/** Trả thuê: thiếu thì trả hết số đang có, không bao giờ âm (BR-03). */
export function payRent(credits: number, rent: number): { credits: number; paid: number } {
  const paid = Math.min(credits, rent)
  return { credits: credits - paid, paid }
}
