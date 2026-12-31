import { DRIFTS } from '@benden/rules'
import { describe, expect, it } from 'vitest'
import { dayTitle, driftBad, driftGot, driftItem, driftLog, driftTitle, roundName } from './tetText'

describe('CN-42: map Tết', () => {
  it('CN-42/AC-13: trên map Tết vali thành cành lộc, map khác vẫn là vali', () => {
    const tet = [driftTitle('tet', 'Ô A'), driftGot('tet', 'Kính', '100 CR'), driftBad('tet', 'Kính', 'ổ kiến lửa'), driftLog('tet', 'Kính', 'Ô A', false), driftLog('tet', 'Kính', 'Ô A', true)]
    for (const s of tet) expect(s.toLowerCase()).not.toContain('vali')
    expect(tet[0]).toBe('Cành lộc nảy ở Ô A')
    expect(tet[1]).toBe('Kính hái lộc được 100 CR')
    expect(driftTitle('sky', 'Ô A')).toBe('Sóng đánh vali lên Ô A')
    expect(driftLog('', 'Kính', 'Ô A', false)).toBe('Kính nhặt được vali ở Ô A')
    // Mỗi món của vali có một món Tết; ổ kiến, thẻ, gạch, vảy vẫn đúng món.
    DRIFTS.forEach((d, i) => {
      const bud = driftItem('tet', i)!
      expect(`${bud.name} ${bud.text}`.toLowerCase()).not.toContain('vali')
      if (d.amount < 0) expect(bud.name).toBe('Ổ kiến lửa')
      expect(driftItem('broken', i)).toBe(d)
    })
    expect([dayTitle(21), dayTitle(24)]).toEqual(['Cả làng về ăn Tết', 'Mùng Một, lân ra sân'])
    expect([roundName(24, 'tet'), roundName(24, 'sky')]).toEqual(['Vòng 24, mùng Một', 'Vòng 24'])
  })
})
