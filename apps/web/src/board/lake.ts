/**
 * Rồng trồi lên giữa hồ (CN-37, DY-37): các mốc của màn diễn, giây kể từ lúc bắt đầu, và chuyện trên hồ mà đĩa xúc xắc,
 * camera cần biết. Không import three: `omens.ts`, `acts.ts` và tiếng cùng đọc.
 */
export type LakeShow = 'spray' | 'snatch'

/** Nước xoáy lên, đĩa chìm xuống; hết quãng này rồng mới phóng lên. */
export const EMERGE = 0.65
/** Phóng lên tới tư thế gầm mất bao lâu. */
export const CLIMB = 1.25
/** Lộn vòng, lao xuống giữa hồ, tới lúc cả đuôi khuất. */
export const PLUNGE = 2.55
/** Đầu chạm nước lần hai sau khi bắt đầu lao chừng này. */
export const SPLASH = 1.3
/** Đĩa chìm xuống hay nổi lên mất bao lâu. */
export const DISH = 0.5
/** Cả màn dài bao lâu, tính tới lúc đĩa nằm lại chỗ cũ. */
export const LAKE_SECONDS: Record<LakeShow, number> = { spray: 7.4, snatch: 6 }
/** Lúc bắt đầu lao xuống. */
export const leaveAt = (kind: LakeShow) => LAKE_SECONDS[kind] - DISH - PLUNGE

export const lake = {
  /** Đĩa đã nhường chỗ tới đâu: 0 là nằm giữa hồ, 1 là khuất hẳn. Bộ hình có rồng ghi, `Dice` đọc. */
  clear: 0,
  /** Có người xóc giữa lúc rồng còn đó: `Dice` xin lại chỗ, rồng lặn ngay. */
  wanted: false,
  /** Màn hình rung mạnh cỡ nào, 0 tới 1; `View` đọc. */
  quake: 0,
}
