import { describe, expect, it } from 'vitest'
import { thinkingMs } from './clock'

describe('đồng hồ lượt', () => {
  const at = { idle: false, overdue: false, rolledAgo: 60_000, showMs: 4500, pace: 2000 }
  it('CN-28/AC-01: 45 giây mỗi việc, người vừa hết giờ còn 15 giây, đang đánh giùm thì theo nhịp bot', () => {
    expect(thinkingMs(at)).toBe(45_000)
    expect(thinkingMs({ ...at, idle: true })).toBe(15_000)
    expect(thinkingMs({ ...at, idle: true, overdue: true })).toBe(2000)
  })
  it('CN-28/AC-01: vừa tung thì cộng thêm thời gian xóc và đi', () => {
    expect(thinkingMs({ ...at, rolledAgo: 0 })).toBe(49_500)
    expect(thinkingMs({ ...at, rolledAgo: 4000 })).toBe(45_500)
  })
})
