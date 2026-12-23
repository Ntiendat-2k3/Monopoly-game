import { BOARD, lotsIn } from './board'
import { levelOf, type Levels } from './build'

/** Thuê phà theo số phà cùng chủ: 1 phà 50, 2 phà 100 (BR-CN04-03). */
export const FERRY_RENT = [0, 50, 100] as const

/** Từ vòng này mọi khoản thuê nhân `LATE_RENT_FACTOR`, để ván đông người không kéo quá dài (BR-CN24-01). */
export const LATE_ROUND = 30
export const LATE_RENT_FACTOR = 2

export function rentFactor(round: number): number {
  return round >= LATE_ROUND ? LATE_RENT_FACTOR : 1
}

/** Mã ô (chuỗi) → sessionId của chủ, như `GameSnapshot.owners`. */
export type Owners = Readonly<Record<string, string>>

/** `level`: cấp lô lúc thu (0 với phà và lô trống). */
export type Rent = { owner: string; rent: number; doubled: boolean; ferries: number; level: number }

/**
 * Thuê phải trả khi đứng ô này ở vòng `round`; null khi ô không bán hoặc vô chủ.
 * Không biết ai đang đứng: bỏ qua lô của chính mình là việc của máy chủ.
 */
export function rentOf(
  tileId: number,
  owners: Owners,
  levels: Levels = {},
  mortgaged: Readonly<Record<string, boolean>> = {},
  round = 1,
): Rent | null {
  const base = baseRent(tileId, owners, levels, mortgaged)
  return base && { ...base, rent: base.rent * rentFactor(round) }
}

function baseRent(tileId: number, owners: Owners, levels: Levels, mortgaged: Readonly<Record<string, boolean>>): Rent | null {
  const tile = BOARD[tileId]
  const owner = owners[String(tileId)]
  if (!tile || !owner) return null
  // Lô, phà đang thế chấp không sinh thuê (BR-09, BR-CN08-03).
  if (mortgaged[String(tileId)]) return null
  if (tile.kind === 'ferry') {
    const ferries = BOARD.filter((t) => t.kind === 'ferry' && owners[String(t.id)] === owner).length
    return { owner, rent: FERRY_RENT[ferries] ?? FERRY_RENT[2], doubled: false, ferries, level: 0 }
  }
  if (tile.kind !== 'lot') return null
  // Có nhà: theo bảng thuê nhà, không gấp đôi (BR-CN05-02).
  const level = levelOf(levels, tileId)
  const withHouses = tile.houseRent[level - 1]
  if (level > 0 && withHouses !== undefined) return { owner, rent: withHouses, doubled: false, ferries: 0, level }
  // Đủ khu (BR-CN04-02): chủ có mọi lô trong khu thì gấp đôi khi lô chưa có nhà.
  const doubled = lotsIn(tile.district).every((t) => owners[String(t.id)] === owner)
  return { owner, rent: doubled ? tile.rent * 2 : tile.rent, doubled, ferries: 0, level: 0 }
}

/** Trả thuê: thiếu thì trả hết số đang có, không bao giờ âm (BR-CN04-04, BR-03). */
export function payRent(credits: number, rent: number): { credits: number; paid: number } {
  const paid = Math.min(credits, rent)
  return { credits: credits - paid, paid }
}
