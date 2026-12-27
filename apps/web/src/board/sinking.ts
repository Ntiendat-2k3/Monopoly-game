/**
 * Rồng dìm đảo (CN-39): các mốc của màn diễn, giây kể từ lúc bắt đầu, và mặt nước đang ngập tới đâu. Không import three:
 * `acts.ts`, camera, quân và tiếng cùng đọc.
 */

/** Rồng lặn khỏi chỗ nằm, phá nước vọt lên trời, rồi quay đầu lao xuống. */
export const LIFT = 2.3
export const AIM = 6
/** Đầu rồng đâm xuống giữa đảo. */
export const STRIKE = AIM + 1.7
/** Đảo khuất hẳn dưới nước: đổi thành bốn mảnh lúc này. */
export const SUNK = STRIKE + 4.3
/** Bốn mảnh bắt đầu nổi lên, rồi đứng yên. */
export const RISE = STRIKE + 5.4
export const UP = RISE + 3.2
/** Từng ô mới trồi lên, cách nhau chừng này. */
export const TILE_GAP = 0.28
export const SINK_SECONDS = UP + 3.2

export const flood = {
  /** Đảo đang chìm bao sâu; quân nổi trên phao khi còn ngập. Bộ hình mới ghi. */
  deep: 0,
  /** Đảo đang nghiêng theo x, theo z. */
  tiltX: 0,
  tiltZ: 0,
  /** Xoáy cuốn quân đi được mấy phần của một vòng. */
  swirl: 0,
  /** Tám ô mới đã mọc bao nhiêu giây; không ở trong cảnh thì là vô cực. */
  tiles: Infinity,
  /** Sóng đang dội qua khe, 0 tới 1: ô mới chìm xuống rồi nổi lại. */
  surge: 0,
}
