import { describe, expect, it } from 'vitest'
import type { Quality } from './look'
import { createPace, SETTLE_MS, sharpness, type Pace } from './pace'

const feed = (gaps: number[], moving: boolean) => {
  const pace = createPace()
  return gaps.map((gap) => pace(gap, moving)).filter((p): p is Exclude<Pace, 'ok'> => p !== 'ok')
}
const times = (n: number, gap: number) => Array.from({ length: n }, () => gap)

describe('CN-17/AC-18: nhịp vẽ của bàn', () => {
  it('CN-17/AC-18: dưới 30 khung mỗi giây thì báo chậm, 60 khung thì không', () => {
    expect(feed(times(24, 40), true)).toEqual(['slow'])
    expect(feed(times(120, 16), true)).toEqual([])
  })
  it('CN-17/AC-18: màn hình 60 Hz kẹt ở 30 khung mỗi giây thì chưa phải chậm', () => {
    expect(feed(times(24, 33.3), true)).toEqual([])
  })
  it('CN-17/AC-18: máy rất chậm (mỗi khung nửa giây) vẫn được báo, không chờ đủ 24 khung', () => {
    expect(feed(times(5, 500), true)).toEqual(['slow'])
  })
  it('CN-17/AC-18: bàn nghỉ giữa hai lần vẽ, hay tab bị ẩn, không tính là chậm', () => {
    expect(feed(times(40, 900), false)).toEqual([])
    expect(feed(times(40, 5000), true)).toEqual([])
  })
  it('CN-17/AC-18: vài khung khựng lẻ không bị tính là chậm', () => {
    expect(feed([...times(20, 16), 300, 300, ...times(26, 16)], true)).toEqual([])
  })
})

describe('CN-17/AC-19: độ nét trên điện thoại dọc', () => {
  it('CN-17/AC-19: mức cao vẽ nét gấp đôi, mức vừa vẫn còn ít nhất 1,5', () => {
    expect(sharpness(2, true, 3)).toBe(2)
    expect(sharpness(1, true, 2)).toBeGreaterThanOrEqual(1.5)
  })
})

describe('CN-17/AC-26: báo máy chậm cho đúng lúc', () => {
  it('CN-17/AC-26: 4 giây đầu sau khi mở bàn dù chậm cũng không báo, sau đó vẫn chậm thì báo', () => {
    const pace = createPace(SETTLE_MS)
    expect(times(80, 50).map((gap) => pace(gap, true))).not.toContain('slow')
    expect(times(24, 50).map((gap) => pace(gap, true))).toContain('slow')
  })
})

describe('CN-17/AC-22: mức đồ họa trên máy tính', () => {
  it('CN-17/AC-22: màn hình một điểm ảnh mỗi điểm vẫn nhẹ đi ở từng mức', () => {
    const levels = [2, 1, 0].map((q) => sharpness(q as Quality, false, 1))
    expect(levels[0]).toBe(1)
    expect(levels[1]).toBeLessThan(1)
    expect(levels[2]).toBeLessThan(levels[1]!)
  })
})
