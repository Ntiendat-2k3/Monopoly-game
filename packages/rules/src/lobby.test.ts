import { describe, expect, it } from 'vitest'
import { canStart, checkPick, firstFree, holdsFirmly } from './lobby'

const seat = (ready: boolean, connected = true) => ({ ready, connected })

describe('CN-20 phòng chờ', () => {
  it('CN-20/AC-01: từ 2 ghế, mọi ghế trừ chủ phòng sẵn sàng và ai cũng đang kết nối thì vào game được', () => {
    expect(canStart([seat(false), seat(true)])).toBe(true)
    expect(canStart([seat(false), seat(true), seat(true), seat(true)])).toBe(true)
    expect(canStart([seat(true)])).toBe(false)
    expect(canStart([seat(false), seat(true), seat(false)])).toBe(false)
    expect(canStart([seat(false), seat(true, false)])).toBe(false)
    expect(canStart([seat(false, false), seat(true)])).toBe(false)
  })

  it('CN-20/AC-02: gán nhân vật trống đầu tiên; không chọn trùng, không đổi khi đã sẵn sàng', () => {
    expect(firstFree(['kinh', 'muc'])).toBe('song')
    const muc = { taken: ['kinh'], ready: false }
    expect(checkPick({ ...muc, character: 'song' })).toEqual({ ok: true })
    expect(checkPick({ ...muc, character: 'kinh' })).toEqual({ ok: false, reason: 'character-taken' })
    expect(checkPick({ ...muc, character: 'abc' })).toEqual({ ok: false, reason: 'bad-character' })
    expect(checkPick({ ...muc, character: 'song', ready: true })).toEqual({ ok: false, reason: 'already-ready' })
    // Mới được gán sẵn thì nhường được; tự chọn hoặc đã sẵn sàng thì giữ chắc.
    expect([[false, false], [true, false], [false, true]].map(([picked, ready]) => holdsFirmly({ picked: picked!, ready: ready! }))).toEqual([false, true, true])
  })
})
