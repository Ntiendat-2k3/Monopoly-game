import { describe, expect, it } from 'vitest'
import { decideJoin } from './seats'

describe('CN-11 nhận ghế', () => {
  it('CN-11/AC-02: phòng chờ cấp ghế mới, cùng tài khoản thì trả ghế cũ, ghế thứ năm room-full', () => {
    const empty = { phase: 'lobby' as const, accounts: new Map(), seatCount: 0 }
    expect(decideJoin({ ...empty, uid: 'u-kinh' })).toEqual({ kind: 'new' })

    const withKinh = {
      phase: 'lobby' as const,
      accounts: new Map([['s1', 'u-kinh']]),
      seatCount: 1,
    }
    expect(decideJoin({ ...withKinh, uid: 'u-muc' })).toEqual({ kind: 'new' })
    expect(decideJoin({ ...withKinh, uid: 'u-kinh' })).toEqual({ kind: 'seat', seat: 's1' })

    const full = {
      phase: 'lobby' as const,
      accounts: new Map([
        ['s1', 'u-1'],
        ['s2', 'u-2'],
        ['s3', 'u-3'],
        ['s4', 'u-4'],
      ]),
      seatCount: 4,
    }
    expect(decideJoin({ ...full, uid: 'u-5' })).toEqual({ kind: 'reject', reason: 'room-full' })
  })

  it('CN-11/AC-03: ván đang chơi trả ghế cũ cho đúng tài khoản, người không có ghế no-seat', () => {
    const playing = {
      phase: 'playing' as const,
      accounts: new Map([
        ['s1', 'u-kinh'],
        ['s2', 'u-muc'],
      ]),
      seatCount: 2,
    }
    const results = ['u-kinh', 'u-tom', 'u-muc'].map((uid) => decideJoin({ ...playing, uid }))
    expect(results).toEqual([
      { kind: 'seat', seat: 's1' },
      { kind: 'reject', reason: 'no-seat' },
      { kind: 'seat', seat: 's2' },
    ])
    expect(results.some((r) => r.kind === 'new')).toBe(false)
  })

  it('CN-12/AC-03: tài khoản vào từ kết nối mới thì nhận đúng ghế đang có, tài khoản khác không lấy được', () => {
    const playing = { phase: 'playing' as const, accounts: new Map([['s1', 'u-kinh']]), seatCount: 1 }
    expect(decideJoin({ ...playing, uid: 'u-kinh' })).toEqual({ kind: 'seat', seat: 's1' })
    expect(decideJoin({ ...playing, uid: 'u-tom' })).toEqual({ kind: 'reject', reason: 'no-seat' })
  })

  it('CN-20/AC-04: chỉ phòng chờ nhận người mới, đã bắt đầu thì no-seat', () => {
    const seats = {
      accounts: new Map([
        ['s1', 'u-kinh'],
        ['s2', 'u-muc'],
      ]),
      seatCount: 2,
      uid: 'u-tom',
    }
    expect(decideJoin({ ...seats, phase: 'lobby' })).toEqual({ kind: 'new' })
    for (const phase of ['order', 'playing', 'ended'] as const) {
      expect(decideJoin({ ...seats, phase })).toEqual({ kind: 'reject', reason: 'no-seat' })
    }
  })
})
