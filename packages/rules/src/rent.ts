import { BOARD, lotsIn } from './board'

/** Thuê phà theo số phà cùng chủ: 1 phà 50, 2 phà 100 (BR-CN04-03). */
export const FERRY_RENT = [0, 50, 100] as const

/** Mã ô (chuỗi) → sessionId của chủ, như `GameSnapshot.owners`. */
export type Owners = Readonly<Record<string, string>>

export type Rent = { owner: string; rent: number; doubled: boolean; ferries: number }

/**
 * Thuê phải trả khi đứng ô này; null khi ô không bán hoặc vô chủ.
 * Không biết ai đang đứng: bỏ qua lô của chính mình là việc của máy chủ.
 */
export function rentOf(tileId: number, owners: Owners): Rent | null {
  const tile = BOARD[tileId]
  const owner = owners[String(tileId)]
  if (!tile || !owner) return null
  if (tile.kind === 'ferry') {
    const ferries = BOARD.filter((t) => t.kind === 'ferry' && owners[String(t.id)] === owner).length
    return { owner, rent: FERRY_RENT[ferries] ?? FERRY_RENT[2], doubled: false, ferries }
  }
  if (tile.kind !== 'lot') return null
  // Đủ khu (BR-CN04-02): chủ có mọi lô trong khu thì gấp đôi khi lô chưa có nhà.
  const doubled = lotsIn(tile.district).every((t) => owners[String(t.id)] === owner)
  return { owner, rent: doubled ? tile.rent * 2 : tile.rent, doubled, ferries: 0 }
}

/** Trả thuê: thiếu thì trả hết số đang có, không bao giờ âm (BR-CN04-04, BR-03). */
export function payRent(credits: number, rent: number): { credits: number; paid: number } {
  const paid = Math.min(credits, rent)
  return { credits: credits - paid, paid }
}
