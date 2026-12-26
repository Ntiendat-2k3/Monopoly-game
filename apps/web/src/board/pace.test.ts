import { describe, expect, it } from 'vitest'
import type { Quality } from './look'
import { createPace, firstLevel, lowerQuality, rememberLower, SETTLE_MS, sharpness, type Pace } from './pace'

const feed = (gaps: number[], moving: boolean, quality: Quality = 1) => {
  const pace = createPace()
  return gaps.map((gap) => pace(gap, moving, quality)).filter((p): p is Exclude<Pace, 'ok'> => p !== 'ok')
}
const times = (n: number, gap: number) => Array.from({ length: n }, () => gap)

describe('CN-17/AC-18: nhịp vẽ của bàn', () => {
  it('CN-17/AC-18: dưới 30 khung mỗi giây thì báo chậm, 60 khung thì không', () => {
    expect(feed(times(24, 40), true)).toEqual(['slow'])
    expect(feed(times(120, 16), true)).toEqual([])
  })
  it('CN-17/AC-18: ở mức cao nhất thì dưới 45 khung mỗi giây đã là chậm', () => {
    expect(feed(times(24, 33.3), true, 2)).toEqual(['slow'])
    expect(feed(times(48, 20), true, 2)).toEqual([])
  })
  it('CN-17/AC-18: đã hạ một mức mà màn hình 60 Hz kẹt ở 30 khung mỗi giây thì không hạ nữa', () => {
    expect(feed(times(24, 33.3), true)).toEqual([])
  })
  it('CN-17/AC-18: máy rất chậm (mỗi khung nửa giây) vẫn được hạ mức, không chờ đủ 24 khung', () => {
    expect(feed(times(5, 500), true)).toEqual(['slow'])
  })
  it('CN-17/AC-18: bàn nghỉ giữa hai lần vẽ, hay tab bị ẩn, không tính là chậm', () => {
    expect(feed(times(40, 900), false)).toEqual([])
    expect(feed(times(40, 5000), true)).toEqual([])
  })
  it('CN-17/AC-18: vài khung khựng lẻ không làm hạ mức', () => {
    expect(feed([...times(20, 16), 300, 300, ...times(26, 16)], true)).toEqual([])
  })
})

describe('CN-17/AC-19: hạ mức hình trên điện thoại dọc', () => {
  it('CN-17/AC-19: mức đầu vẽ nét gấp đôi, hạ một mức vẫn còn ít nhất 1,5', () => {
    expect(sharpness(2, true, 3)).toBe(2)
    expect(lowerQuality(2)).toBe(1)
    expect(sharpness(1, true, 2)).toBeGreaterThanOrEqual(1.5)
  })
  it('CN-17/AC-19: hạ tới mức thấp nhất thì đứng lại', () => {
    expect(lowerQuality(1)).toBe(0)
    expect(lowerQuality(0)).toBe(0)
  })
})

describe('CN-17/AC-26: hạ mức hình cho đúng lúc', () => {
  const day = 24 * 3600_000
  it('CN-17/AC-26: 4 giây đầu sau khi mở bàn dù chậm cũng không hạ, sau đó vẫn chậm thì hạ', () => {
    const pace = createPace(SETTLE_MS)
    expect(times(80, 50).map((gap) => pace(gap, true, 2))).not.toContain('slow')
    expect(times(24, 50).map((gap) => pace(gap, true, 2))).toContain('slow')
  })
  it('CN-17/AC-26: lần đầu nhớ 1 ngày rồi thử lại mức cao; thử lại vẫn chậm thì nhớ 7 ngày', () => {
    const first = rememberLower(null, 1, 0)
    expect(firstLevel(first, 0.9 * day)).toBe(1)
    expect(firstLevel(first, 1.1 * day)).toBe(2)
    const second = rememberLower(first, 1, 1.1 * day)
    expect(firstLevel(second, 7 * day)).toBe(1)
    expect(firstLevel(second, 8.2 * day)).toBe(2)
  })
  it('CN-17/AC-26: hạ hai mức liền trong một ván chỉ tính một lần', () => {
    const saved = rememberLower(rememberLower(null, 1, 0), 0, 60_000)
    expect(firstLevel(saved, 0.5 * day)).toBe(0)
    expect(firstLevel(saved, 1.1 * day)).toBe(2)
  })
  it('CN-17/AC-26: chưa nhớ gì hay dữ liệu lạ thì bắt đầu ở mức cao nhất', () => {
    expect(firstLevel(null, 0)).toBe(2)
    expect(firstLevel({ level: 9, at: 0 }, 1)).toBe(2)
  })
})

describe('CN-17/AC-22: hạ mức hình trên máy tính', () => {
  it('CN-17/AC-22: màn hình một điểm ảnh mỗi điểm vẫn nhẹ đi ở từng mức', () => {
    const levels = [2, 1, 0].map((q) => sharpness(q as Quality, false, 1))
    expect(levels[0]).toBe(1)
    expect(levels[1]).toBeLessThan(1)
    expect(levels[2]).toBeLessThan(levels[1]!)
  })
})
