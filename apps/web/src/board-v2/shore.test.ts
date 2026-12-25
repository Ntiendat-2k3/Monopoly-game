import { describe, expect, it } from 'vitest'
import { coast } from '../board/islandShape'
import { ISLETS, WATER_Y, landHeight, rayTo, shore, waveHeight } from './shore'

const around = Array.from({ length: 360 }, (_, i) => (i / 360) * Math.PI * 2)

describe('CN-29: đường bờ', () => {
  it('CN-29/AC-04: đảo lớn trùng đường bờ v1 ở mọi góc', () => {
    for (const a of around) {
      const r = rayTo(a, 0)
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      expect(Math.abs(coast(x, z)), `góc ${a}`).toBeLessThan(0.001)
      expect(shore(x, z)).toBeCloseTo(coast(x, z), 6)
    }
  })
  it('CN-29/AC-04: ba đảo nhỏ có bờ riêng, nằm ngoài đảo lớn', () => {
    expect(ISLETS).toHaveLength(3)
    for (const [x, z, r] of ISLETS) {
      expect(shore(x, z)).toBeCloseTo(-r, 6)
      expect(coast(x, z) - r).toBeGreaterThan(1)
    }
  })
  it('CN-29/AC-04: đất cao hơn mặt nước ở trong bờ, thấp hơn ở ngoài bờ, dốc xuống dần', () => {
    let before = Infinity
    for (let d = -2; d <= 3; d += 0.05) {
      const y = landHeight(d)
      expect(y).toBeLessThanOrEqual(before)
      before = y
      if (d < -0.02) expect(y).toBeGreaterThan(WATER_Y)
      if (d > 0.05) expect(y).toBeLessThan(WATER_Y)
    }
  })
  it('CN-29/AC-04: sát bờ thì nước lặng, ngoài khơi có sóng', () => {
    const r = rayTo(0, 0)
    expect(Math.abs(waveHeight(r, 0, 3))).toBeLessThan(1e-9)
    expect(Math.max(...around.map((t) => Math.abs(waveHeight(r + 6, 0, t * 5))))).toBeGreaterThan(0.03)
  })
})
