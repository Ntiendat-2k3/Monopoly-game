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

/** Từng mảnh đang lún bao sâu, theo thứ tự `pieceAt` (nước dâng, vòng 40 tới 60). Bộ hình mới ghi, cũng là uniform `uSag` của nó. */
export const sag = { x: 0, y: 0, z: 0, w: 0 }

/** Mặt đất ở điểm này của bàn đã vỡ đang lún bao sâu; giữa khe thì không. */
export function sagAt(x: number, z: number): number {
  if (sag.x + sag.y + sag.z + sag.w === 0) return 0
  // Hai khe chéo nhau: ở hàng ô, mỗi khe lệch nửa ô.
  const [a, b] = [x + 0.5 * Math.sign(z), z - 0.5 * Math.sign(x)]
  const dry = Math.min(1, Math.max(0, (Math.min(Math.abs(a), Math.abs(b)) - 0.8) / 0.3))
  return dry * (a > 0 ? (b > 0 ? sag.x : sag.w) : b > 0 ? sag.y : sag.z)
}

/** Mặt nước quanh đảo; vật nổi thì nằm ở đây. */
export const SEA_Y = -0.24
/** Đứng ở (x, z) thì cao bao nhiêu so với mặt ô: đất lún thì nổi trên mặt nước, nhấp nhô theo `bob`. */
export const afloat = (x: number, z: number, bob = 0): number => {
  const s = sagAt(x, z)
  return s === 0 ? 0 : Math.max(-s, SEA_Y + bob)
}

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
