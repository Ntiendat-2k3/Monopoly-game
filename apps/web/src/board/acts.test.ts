import { describe, expect, it } from 'vitest'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { actExtras, actsOf, extrasOf } from './acts'

const line = (seq: number, reason: LogReason, from = '', amount = 0, tile = -1): LogEntry => ({ seq, from, to: '', amount, reason, tile })
const game = (over: Partial<GameSnapshot> = {}) => ({ stateVersion: 7, thief: { tile: 2, bag: 50, back: 0 }, drift: -1, storm: -1, log: [], ...over }) as unknown as GameSnapshot
const next = (over: Partial<GameSnapshot> = {}) => game({ stateVersion: 8, ...over })
const names = (prev: GameSnapshot, now: GameSnapshot) => actsOf(prev, now, 'a').map((x) => x.line.reason)

describe('CN-38: chuyện bất ngờ diễn lần lượt', () => {
  it('CN-38/AC-25: mỗi chuyện một cảnh, theo đúng thứ tự máy chủ làm', () => {
    const log = [line(1, 'thief', '', 0, 12), line(2, 'rob', 'a', 20), line(3, 'rob', 'b', 20), line(4, 'spray', '', 80), line(5, 'storm', 'a', 0, 6), line(6, 'storm', 'b', 0, 3), line(7, 'drift-in', '', 0, 8)]
    expect(names(game(), next({ log }))).toEqual(['thief', 'spray', 'storm', 'drift-in'])
    expect(names(game({ log: log.slice(0, 4) }), next({ log }))).toEqual(['storm', 'drift-in'])
  })

  it('CN-38/AC-25: mình bị móc túi thì thẻ ghi số của mình; trộm chạy mà không móc được ai thì không có thẻ', () => {
    const run = line(1, 'thief', '', 0, 12)
    expect(actsOf(game(), next({ log: [run, line(2, 'rob', 'a', 20)] }), 'a')[0]!.line).toMatchObject({ from: 'a', amount: 20 })
    expect(actsOf(game(), next({ log: [run, line(2, 'rob', 'b', 20)] }), 'a')[0]).toMatchObject({ line: run })
    expect(actsOf(game(), next({ log: [run] }), 'a')[0]!.quiet).toBe(true)
    expect(actsOf(game({ thief: { tile: -1, bag: 0, back: 3 } }), next({ log: [run] }), 'a')[0]!.quiet).toBeUndefined()
  })

  it('CN-38/AC-25: lỡ trạng thái thì không diễn; bàn đứng ở cảnh cũ tới khi cảnh mới bắt đầu', () => {
    const now = next({ thief: { tile: 12, bag: 70, back: 0 }, storm: 0, log: [line(1, 'thief', '', 0, 12), line(2, 'rob', 'b', 20), line(3, 'storm-warn', '', 0, 1)] })
    expect(actsOf(game(), { ...now, stateVersion: 9 }, 'a')).toEqual([])
    const [run, warn] = actsOf(game(), now, 'a')
    const first = actExtras(extrasOf(game()), run!, game(), now, 100)
    expect(first).toMatchObject({ thief: { tile: 12, bag: 70 }, from: 2, storm: -1, act: 'thief', start: 100 })
    expect(actExtras(first, warn!, game(), now, 200)).toMatchObject({ storm: 0, act: 'storm-warn', from: -1 })
  })
})
