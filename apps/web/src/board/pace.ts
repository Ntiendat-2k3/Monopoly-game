import type { Quality } from './look'

/** Chừng này khung liền nhau thì xét, để lần tải mẫu hay dựng bóng đầu tiên không bị tính. */
const WINDOW = 24
/** Máy rất chậm thì không bắt chờ đủ khung: đã chuyển động chừng này là xét. */
const ENOUGH_MS = 2000
const FEW = 5
/**
 * Khung lâu hơn chừng này là chậm. Đang ở mức cao nhất thì đòi 45 khung mỗi giây: bớt điểm ảnh gần như không thấy mà mượt hẳn.
 * Bỏ bóng và cảnh động thì thấy rõ, nên chỉ làm khi dưới 30.
 */
const SLOW_MS: Record<Quality, number> = { 2: 22.5, 1: 34, 0: 34 }
/** Không có gì chuyển động mà hở chừng này là bàn đang nghỉ. */
const REST_MS = 400
/** Hở tới mức này là tab bị ẩn hay máy ngủ. */
const AWAY_MS = 3000

export type Pace = 'ok' | 'slow'

/** Vừa mở bàn thì máy còn bận dựng cảnh, tải tiếng: chừng này đầu tiên không xét (CN-17/AC-26). */
export const SETTLE_MS = 4000

const DAY_MS = 24 * 3600_000
/** Mức đã phải hạ trên máy này. `times`: số lần thử lại mức cao mà vẫn phải hạ, tính cả lần đầu. */
export type Lowered = { level: number; at: number; times?: number }
/** Lần đầu chỉ nhớ một ngày, có khi hôm đó máy đang bận; thử lại vẫn chậm thì là máy yếu thật, nhớ một tuần. */
const holds = (saved: Lowered, now: number) => now - saved.at < ((saved.times ?? 1) > 1 ? 7 : 1) * DAY_MS

/** Mức hình lúc mở bàn. */
export function firstLevel(saved: Lowered | null, now: number): Quality {
  return saved && (saved.level === 0 || saved.level === 1) && holds(saved, now) ? saved.level : 2
}

/** Ghi lại khi vừa hạ mức. Hạ tiếp trong lúc mức cũ còn hiệu lực là cùng một lần. */
export function rememberLower(saved: Lowered | null, level: Quality, now: number): Lowered {
  const times = saved ? (saved.times ?? 1) + (holds(saved, now) ? 0 : 1) : 1
  return { level, at: now, times }
}

/**
 * Số điểm ảnh vẽ trên mỗi điểm màn hình ở một mức hình. Điện thoại dọc vẽ nét gấp đôi: thấp hơn 1,5 là chữ trên ô nhoè (YC-65).
 * Màn hình máy tính thường chỉ có một điểm ảnh mỗi điểm: mức thấp phải xuống dưới 1 mới nhẹ đi.
 */
export function sharpness(quality: Quality, portrait: boolean, device: number): number {
  const most = portrait ? { 2: 2, 1: 1.6, 0: 1.25 }[quality] : { 2: 1.5, 1: 1.25, 0: 1 }[quality]
  return Math.min(most, device * { 2: 1, 1: 0.85, 0: 0.75 }[quality])
}

/** Mức kế tiếp khi máy vẽ không kịp: bớt điểm ảnh trước, bỏ bóng đổ sau cùng. */
export const lowerQuality = (now: Quality): Quality => (now === 2 ? 1 : 0)

/**
 * Nhịp vẽ của bàn: đưa vào khoảng hở trước mỗi khung, khung trước có vật đang chuyển động (`moving`) hay không; đủ số liệu thì
 * trả lời một lần rồi đếm lại. Bỏ qua `settle` mili giây đầu. Bàn vẽ theo yêu cầu nên hở dài thường là nghỉ, trừ khi vật còn đang chuyển động dở.
 */
export function createPace(settle = 0) {
  let waited = 0
  let times: number[] = []
  let total = 0
  const reset = () => {
    times = []
    total = 0
  }
  return (gap: number, moving: boolean, quality: Quality): Pace => {
    if (gap > AWAY_MS || (gap > REST_MS && !moving)) {
      reset()
      return 'ok'
    }
    if (waited < settle) {
      waited += gap
      return 'ok'
    }
    times.push(gap)
    total += gap
    if (times.length < WINDOW && (total < ENOUGH_MS || times.length < FEW)) return 'ok'
    const middle = times.sort((a, b) => a - b)[times.length >> 1]!
    reset()
    return middle > SLOW_MS[quality] ? 'slow' : 'ok'
  }
}
