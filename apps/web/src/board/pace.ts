import { LOWER, type Quality } from './look'

/** Chừng này khung liền nhau thì xét, để lần tải mẫu hay dựng bóng đầu tiên không bị tính. */
const WINDOW = 24
/** Máy rất chậm thì không bắt chờ đủ khung: đã chuyển động chừng này là xét. */
const ENOUGH_MS = 2000
const FEW = 5
/** Chậm hơn 40 khung mỗi giây: màn hình 60 Hz mà hụt nhịp thì kẹt ở đúng 33,3 ms. */
const HEAVY_MS = 25
/** Chậm hơn 30 khung mỗi giây. */
const SLOW_MS = 34
/** Chậm hơn 15 khung mỗi giây. */
const CRAWL_MS = 68
/** Không có gì chuyển động mà hở chừng này là bàn đang nghỉ. */
const REST_MS = 400
/** Hở tới mức này là tab bị ẩn hay máy ngủ. */
const AWAY_MS = 3000

export type Pace = 'ok' | 'heavy' | 'slow' | 'crawl'

/** Số điểm ảnh vẽ trên mỗi điểm màn hình ở một mức hình. Điện thoại dọc vẽ nét gấp đôi: thấp hơn 1,5 là chữ trên ô nhoè (YC-65). */
export function maxDpr(quality: Quality, portrait: boolean): number {
  return portrait ? { 2: 2, 1.5: 2, 1: 1.6, 0: 1.25 }[quality] : { 2: 1.5, 1.5: 1.5, 1: 1.25, 0: 1 }[quality]
}

/** Mức kế tiếp khi máy vẽ không kịp: bỏ quầng sáng trước, giảm độ nét sau. */
export function lowerQuality(now: Quality, pace: Exclude<Pace, 'ok'>): Quality {
  // Kẹt ở 30 khung mỗi giây thì bỏ quầng sáng; độ nét và bóng đổ chỉ bớt khi còn chậm hơn thế.
  if (pace === 'heavy' && now <= 1.5) return now
  // Chậm hẳn thì bớt luôn cả độ nét.
  if (now === 2 && pace === 'crawl') return 1
  return LOWER[now]
}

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
  return (gap: number, moving: boolean): Pace => {
    if (gap > AWAY_MS || (gap > REST_MS && !moving)) {
      reset()
      return 'ok'
    }
    times.push(gap)
    total += gap
    if (times.length < WINDOW && (total < ENOUGH_MS || times.length < FEW)) return 'ok'
    const middle = times.sort((a, b) => a - b)[times.length >> 1]!
    reset()
    return middle > CRAWL_MS ? 'crawl' : middle > SLOW_MS ? 'slow' : middle > HEAVY_MS ? 'heavy' : 'ok'
  }
}
