/** Đấu giá kín: giá tối thiểu và thời gian mỗi vòng (BR-CN03-02, Q-06). */
export const MIN_BID = 10
export const AUCTION_SECONDS = 20

/** Giá kín theo người; 0 là bỏ qua (kể cả hết giờ chưa gửi). */
export type Bids = Record<string, number>

export type AuctionOutcome = { winner: string; price: number } | { none: true } | { rebid: string[] }

/**
 * Chốt một vòng: giá cao nhất thắng; mọi người bỏ qua thì không ai thắng.
 * Bằng giá cao nhất: vòng 1 cho nhóm đó đấu lại, vòng 2 chọn theo thứ tự ưu tiên (YC-08).
 */
export function resolveAuction(bids: Bids, round: 1 | 2, priority: readonly string[]): AuctionOutcome {
  const max = Math.max(0, ...Object.values(bids))
  if (max === 0) return { none: true }
  const top = Object.keys(bids).filter((id) => bids[id] === max)
  const [only, ...rest] = top
  if (only !== undefined && rest.length === 0) return { winner: only, price: max }
  if (round === 1) return { rebid: top }
  const winner = priority.find((id) => top.includes(id)) ?? top[0]!
  return { winner, price: max }
}

/** Thứ tự ưu tiên khi hoà: thứ tự lượt, bắt đầu từ người ngồi sau người đang tới lượt (BR-CN03-03). */
export function auctionPriority(order: readonly string[], turn: string): string[] {
  const i = order.indexOf(turn)
  if (i < 0) return [...order]
  return [...order.slice(i + 1), ...order.slice(0, i + 1)]
}
