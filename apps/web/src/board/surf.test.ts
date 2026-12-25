import { describe, expect, it } from 'vitest'
import { CRASH_SECONDS, SURF_SECONDS, surfWait, swell } from './surf'

describe('CN-19/AC-18: sóng to vỗ bờ', () => {
  it('CN-19/AC-18: lần đầu sau 8 đến 15 giây, các lần sau cách nhau 20 đến 45 giây', () => {
    expect([surfWait(true, () => 0), surfWait(true, () => 1), surfWait(false, () => 0), surfWait(false, () => 1)]).toEqual([8_000, 15_000, 20_000, 45_000])
  })

  it('CN-19/AC-18: sóng tiến dần vào bờ, chạm bờ rồi mới tràn lên cát, không tới cỏ, rút hết mà không giật cục', () => {
    let last = swell(0)
    expect(last).toMatchObject({ force: 0, run: 0 })
    for (let t = 0.05; t <= SURF_SECONDS + 0.1; t += 0.05) {
      const now = swell(t)
      if (t < CRASH_SECONDS) expect(now.off).toBeLessThan(last.off)
      if (t < CRASH_SECONDS - 0.25) expect(now.run).toBe(0)
      // Cỏ bắt đầu cách bờ gần 1.
      expect(now.run).toBeLessThan(0.7)
      expect(Math.abs(now.run - last.run)).toBeLessThan(0.05)
      expect(Math.abs(now.force - last.force)).toBeLessThan(0.06)
      last = now
    }
    expect(swell(CRASH_SECONDS).off).toBe(0)
    expect(swell(SURF_SECONDS)).toEqual({ off: 0, force: 0, run: 0 })
  })
})
