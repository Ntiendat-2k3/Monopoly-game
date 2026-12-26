import { describe, expect, it, vi } from 'vitest'
import type { GameSnapshot, LogEntry } from '@benden/protocol'
import { omenOf, omens } from './omens'

const player = (bankrupt = false) => ({ bankrupt, character: 'lua' }) as GameSnapshot['players'][string]
const game = (over: Partial<GameSnapshot> = {}) =>
  ({ stateVersion: 7, phase: 'playing', winner: '', levels: {}, festival: -1, log: [], players: { a: player(), b: player() }, ...over }) as GameSnapshot
const next = (over: Partial<GameSnapshot> = {}) => game({ stateVersion: 8, ...over })
const salary = { seq: 3, from: '', to: 'a', amount: 200, reason: 'salary', tile: -1 } as LogEntry

describe('CN-32: chuyện lớn trong ván', () => {
  it('CN-32/AC-03: mỗi chuyện ra đúng một cảnh', () => {
    expect(omenOf(game({ levels: { 1: 4 } }), next({ levels: { 1: 5 } }))).toEqual({ kind: 'roar' })
    expect(omenOf(game(), next({ players: { a: player(), b: player(true) } }))).toEqual({ kind: 'dive' })
    expect(omenOf(game(), next({ log: [salary] }))).toEqual({ kind: 'pearl', tile: 0 })
    expect(omenOf(game(), next({ festival: 24 }))).toEqual({ kind: 'pearl', tile: 24 })
    expect(omenOf(game(), next({ phase: 'ended', winner: 'a' }))).toEqual({ kind: 'coil', winner: 'lua' })
  })

  it('CN-32/AC-03: nhiều chuyện một lúc thì chuyện lớn hơn thắng', () => {
    const out = { players: { a: player(), b: player(true) } }
    expect(omenOf(game(), next({ ...out, phase: 'ended', winner: 'a' }))?.kind).toBe('coil')
    expect(omenOf(game(), next({ ...out, log: [salary] }))?.kind).toBe('dive')
  })

  it('CN-32/AC-03: lỡ trạng thái, chuyện cũ hay xây nhà thường thì không có gì', () => {
    expect(omenOf(game(), game({ stateVersion: 9, levels: { 1: 5 } }))).toBeNull()
    expect(omenOf(game({ levels: { 1: 5 } }), next({ levels: { 1: 5 } }))).toBeNull()
    expect(omenOf(game({ levels: { 1: 5 } }), next({ levels: { 1: 4 } }))).toBeNull()
    expect(omenOf(game({ levels: { 1: 2 } }), next({ levels: { 1: 3 } }))).toBeNull()
    expect(omenOf(game({ log: [salary] }), next({ log: [salary] }))).toBeNull()
    expect(omenOf(game({ festival: 24 }), next({ festival: 24 }))).toBeNull()
  })

  it('CN-32/AC-03: không ai nghe thì không ai diễn', () => {
    expect(omens.send({ kind: 'roar' })).toBe(false)
    const listen = vi.fn(() => true)
    const stop = omens.listen(listen)
    expect(omens.send({ kind: 'roar' })).toBe(true)
    stop()
    expect(omens.send({ kind: 'roar' })).toBe(false)
    expect(listen).toHaveBeenCalledTimes(1)
  })

  it('CN-37/AC-10: rồng giữa hồ phun nước, quắp tiền; cùng lúc thì phun nước, có người cháy túi thì thôi', () => {
    const line = (seq: number, reason: 'spray' | 'snatch') => ({ seq, from: '', to: '', amount: 100, reason, tile: -1 }) as const
    expect(omenOf(game(), next({ log: [line(1, 'spray')] }))).toEqual({ kind: 'spray' })
    expect(omenOf(game(), next({ log: [line(1, 'snatch')] }))).toEqual({ kind: 'snatch' })
    // Đủ cống: rồng cũng lên thu.
    expect(omenOf(game(), next({ log: [{ ...line(1, 'snatch'), reason: 'tribute' }] }))).toEqual({ kind: 'snatch' })
    expect(omenOf(game(), next({ log: [line(1, 'spray'), line(2, 'snatch')] }))).toEqual({ kind: 'spray' })
    expect(omenOf(game(), next({ players: { a: player(), b: player(true) }, log: [line(1, 'spray')] }))).toEqual({ kind: 'dive' })
  })
})
