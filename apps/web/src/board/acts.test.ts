import { describe, expect, it } from 'vitest'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { actExtras, actsOf, extrasOf } from './acts'
import { SHOW_MS } from './omens'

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

  it('CN-38/AC-27: tới lúc góp cống thì rồng lên trước, không có thẻ báo; góp xong thì thu, tiền bay từ ô của nhà phải trả', () => {
    const paying = { turnStep: 'tribute' } as Partial<GameSnapshot>
    const [rise, ...none] = actsOf(game({ turnStep: 'end' }), next(paying), 'a')
    expect(none).toEqual([])
    expect(rise).toMatchObject({ omen: { kind: 'demand' }, quiet: true })
    // Thêm một người chọn xong: rồng vẫn đứng đó, không diễn lại.
    expect(actsOf(game(paying), next(paying), 'a')).toEqual([])
    const players = { a: { position: 7 }, b: { position: 31 } } as unknown as GameSnapshot['players']
    const all = [line(1, 'tribute', 'a', 50), line(2, 'tribute', 'b', 50)]
    expect(actsOf(game(paying), next({ turnStep: 'roll', players, log: all }), 'a').map((x) => x.omen)).toEqual([{ kind: 'snatch', from: [7, 31] }])
    expect(actsOf(game(paying), next({ turnStep: 'roll', players, log: [line(1, 'snatch', 'b', 100)] }), 'a').map((x) => x.omen)).toEqual([{ kind: 'snatch', from: [31] }])
    // Góp thiếu: một cảnh cho cả phần các nhà đã góp lẫn phần bị quắp, thẻ nói về người bị quắp.
    const short = actsOf(game(paying), next({ turnStep: 'roll', players, log: [line(1, 'tribute', 'a', 50), line(2, 'snatch', 'b', 100)] }), 'a')
    expect(short.map((x) => [x.omen, x.line.reason])).toEqual([[{ kind: 'snatch', from: [7, 31] }, 'snatch']])
  })

  it('CN-38/AC-28: vừa tặng vừa đòi thì phun nước xong đứng lại đòi luôn; có chuyện khác xen giữa thì lặn rồi lên lại', () => {
    const paying = { turnStep: 'tribute' } as Partial<GameSnapshot>
    const gift = line(1, 'spray', '', 80)
    const [spray, demand] = actsOf(game(), next({ ...paying, log: [gift] }), 'a')
    expect(spray).toMatchObject({ omen: { kind: 'spray', stay: true } })
    expect(spray!.ms).toBeLessThan(SHOW_MS.spray - 3000)
    expect(demand!.omen).toEqual({ kind: 'demand' })
    expect(actsOf(game(), next({ ...paying, log: [gift, line(2, 'kin', '', 50)] }), 'a').map((x) => x.omen)).toEqual([{ kind: 'spray' }, undefined, { kind: 'demand' }])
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
