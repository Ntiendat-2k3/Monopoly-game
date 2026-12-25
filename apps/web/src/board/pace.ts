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
 * trả lời một lần rồi đếm lại. Bàn vẽ theo yêu cầu nên hở dài thường là nghỉ, trừ khi vật còn đang chuyển động dở.
 */
export function createPace() {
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
    times.push(gap)
    total += gap
    if (times.length < WINDOW && (total < ENOUGH_MS || times.length < FEW)) return 'ok'
    const middle = times.sort((a, b) => a - b)[times.length >> 1]!
    reset()
    return middle > SLOW_MS[quality] ? 'slow' : 'ok'
  }
}
