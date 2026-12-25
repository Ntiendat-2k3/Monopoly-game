/** Mỗi việc trong lượt được nghĩ chừng này, hết thì máy chủ chọn cách an toàn thay (BR-CN28-01). */
export const TURN_MS = 45_000
/** Người vừa để hết giờ thì lượt sau chỉ còn chừng này, tới khi họ bấm gì đó. */
export const IDLE_TURN_MS = 15_000
/** Đồng hồ hiện ra khi còn chừng này. */
export const CLOCK_SHOWN_MS = 20_000

/**
 * Được nghĩ bao lâu cho việc sắp tới; `rolledAgo` là mili giây từ lần tung gần nhất.
 * Các máy còn diễn lần tung thì chưa tính giờ. Đã hết giờ một lần trong lượt này thì các việc còn lại chạy theo `pace`.
 */
export function thinkingMs(at: { idle: boolean; overdue: boolean; rolledAgo: number; showMs: number; pace: number; full?: number; short?: number }): number {
  const base = at.overdue ? at.pace : at.idle ? (at.short ?? IDLE_TURN_MS) : (at.full ?? TURN_MS)
  return base + Math.max(0, at.showMs - at.rolledAgo)
}
