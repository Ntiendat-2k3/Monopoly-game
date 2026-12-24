import { describe, expect, it } from 'vitest'
import { createPace, lowerQuality, maxDpr, type Pace } from './pace'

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
  it('CN-17/AC-18: màn hình 60 Hz kẹt ở 30 khung mỗi giây thì báo nặng', () => {
    expect(feed(times(24, 33.3), true)).toEqual(['heavy'])
  })
  it('CN-17/AC-18: máy rất chậm (mỗi khung nửa giây) vẫn được hạ mức, không chờ đủ 24 khung', () => {
    expect(feed(times(5, 500), true)).toEqual(['crawl'])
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
  it('CN-17/AC-19: bỏ quầng sáng trước mà vẫn nét gấp đôi', () => {
    expect(lowerQuality(2, 'heavy')).toBe(1.5)
    expect(lowerQuality(2, 'slow')).toBe(1.5)
    expect(maxDpr(1.5, true)).toBe(maxDpr(2, true))
    expect(maxDpr(2, true)).toBe(2)
  })
  it('CN-17/AC-19: đã bỏ quầng sáng thì chỉ dưới 30 khung mỗi giây mới giảm độ nét', () => {
    expect(lowerQuality(1.5, 'heavy')).toBe(1.5)
    expect(lowerQuality(1.5, 'slow')).toBe(1)
    expect(maxDpr(1, true)).toBeGreaterThanOrEqual(1.5)
  })
  it('CN-17/AC-19: dưới 15 khung mỗi giây thì giảm cả hai cùng lúc', () => {
    expect(lowerQuality(2, 'crawl')).toBe(1)
  })
})
