import { describe, expect, it } from 'vitest'
import { coast } from '../board/islandShape'
import { CAPE, ISLETS, WATER_Y, capeEdge, landHeight, rayTo, shore, waveHeight } from './shore'

const around = Array.from({ length: 360 }, (_, i) => (i / 360) * Math.PI * 2)

describe('CN-29: đường bờ', () => {
  it('CN-29/AC-04: đảo lớn trùng đường bờ v1 ở mọi góc, trừ mỏm cát phía sau', () => {
    let same = 0
    for (const a of around) {
      const r = rayTo(a, 0)
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      if (capeEdge(x, z) < CAPE.blend) continue
      same++
      expect(Math.abs(coast(x, z)), `góc ${a}`).toBeLessThan(0.001)
      expect(shore(x, z)).toBeCloseTo(coast(x, z), 6)
    }
    expect(same).toBeGreaterThan(280)
  })
  it('CN-29/AC-12: mỏm cát phía sau liền với đảo, nhô ra biển đủ chỗ cho rồng gác đầu', () => {
    for (let z = -6; z >= -10.4; z -= 0.2) expect(shore(2.5, z), `z ${z.toFixed(1)}`).toBeLessThan(-0.4)
    expect(shore(2.5, -11.3)).toBeGreaterThan(0)
    // Bờ cũ ở đó chỉ tới chừng 8.
    expect(coast(2.5, -9)).toBeGreaterThan(0.5)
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
