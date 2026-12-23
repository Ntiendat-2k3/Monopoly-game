import { describe, expect, it } from 'vitest'
import { createPace, type Pace } from './pace'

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
