/**
 * Rồng trồi lên giữa hồ (CN-37, DY-37): các mốc của màn diễn, giây kể từ lúc bắt đầu, và chuyện trên hồ mà đĩa xúc xắc,
 * camera cần biết. Không import three: `omens.ts`, `acts.ts` và tiếng cùng đọc.
 */
export type LakeShow = 'spray' | 'demand' | 'snatch'

/** Rồng đang nằm quanh đảo lặn xuống mất bao lâu; đảo rung lên từ lúc này. */
export const DIVE = 2
/** Nước hồ xoáy lên, đĩa chìm xuống. */
export const SWIRL = 1.9
/** Rồng phá nước phóng lên. */
export const EMERGE = SWIRL + 0.65
/** Phóng lên tới tư thế gầm mất bao lâu. */
export const CLIMB = 1.25
/** Đã vươn hết cổ, đứng giữa hồ. Đòi cống thì đứng đó chờ cả bàn góp. */
export const POSED = EMERGE + CLIMB
/** Gầm và phun nước bao lâu rồi mới lao xuống. Đòi cống thì chỉ gầm, không lao. */
export const REIGN: Record<LakeShow, number> = { spray: 2.3, demand: 1, snatch: 1.7 }
/** Tung mình lên, lao xuống giữa hồ, tới lúc chót đuôi khuất. */
export const PLUNGE = 3
/** Máy đứng xa cho thấy rồng lặn, rồi mới bay lại gần hồ: bắt đầu bay lúc này. */
export const CLOSE_IN = 1.75
/** Đầu chạm nước lần hai, rồi đuôi quật xuống nước, sau khi bắt đầu lao chừng này. */
export const SPLASH = 1.35
export const SLAP = PLUNGE - 0.12
/** Đĩa chìm xuống hay nổi lên mất bao lâu. */
export const DISH = 0.5
/** Đã đứng giữa hồ rồi thì từ lúc thu tiền tới lúc đĩa nằm lại chỗ cũ. */
export const COLLECT_SECONDS = REIGN.snatch + PLUNGE + DISH
/** Cả màn dài bao lâu, từ lúc lặn quanh đảo tới lúc đĩa nằm lại chỗ cũ. */
export const LAKE_SECONDS = { spray: POSED + REIGN.spray + PLUNGE + DISH, snatch: POSED + COLLECT_SECONDS }
/** Diễn một mạch thì lúc này bắt đầu lao xuống. */
export const leaveAt = (kind: LakeShow) => POSED + REIGN[kind]

export const lake = {
  /** Đĩa đã nhường chỗ tới đâu: 0 là nằm giữa hồ, 1 là khuất hẳn. Bộ hình có rồng ghi, `Dice` đọc. */
  clear: 0,
  /** Đảo đang bay thì giữa bàn là ổ rồng: đĩa hiện trên cao chừng này, từ lúc tung tới khi quân đi xong. 0 là nằm giữa hồ (CN-41). */
  aloft: 0,
  /** Có người xóc giữa lúc rồng còn đó: `Dice` xin lại chỗ, rồng lặn ngay. */
  wanted: false,
  /** Còn mấy giây nữa rồng mới đứng hẳn giữa hồ; đứng rồi là 0. Có cảnh rồng thì bộ hình ghi ngay lúc nhận. */
  rising: 0,
  /** Màn hình rung mạnh cỡ nào, 0 tới 1; `View` đọc. */
  quake: 0,
  /** Rồng đang có việc. Máy yếu thì cảnh nền đứng yên, chỉ chạy lúc này (CN-32/AC-13). */
  busy: false,
}
