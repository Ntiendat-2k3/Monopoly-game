import { describe, expect, it } from 'vitest'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { actExtras, actsOf, extrasOf, pushedOff } from './acts'
import { EMERGE } from './lake'
import { compare } from './motion'
import { SHOW_MS } from './omens'

const line = (seq: number, reason: LogReason, from = '', amount = 0, tile = -1): LogEntry => ({ seq, from, to: '', amount, reason, tile })
const game = (over: Partial<GameSnapshot> = {}) => ({ stateVersion: 7, thief: { tile: 2, bag: 50, back: 0 }, drift: -1, storm: -1, log: [], ...over }) as unknown as GameSnapshot
const next = (over: Partial<GameSnapshot> = {}) => game({ stateVersion: 8, ...over })
const names = (prev: GameSnapshot, now: GameSnapshot) => actsOf(prev, now, 'a').map((x) => x.line.reason)

describe('CN-40: ma cháy túi', () => {
  it('CN-40/AC-09: bị hù là một cảnh, thẻ mua chờ diễn xong; bàn biết ma nào hù ở ô nào', () => {
    const ghost = { bankrupt: true, outBy: 'bankrupt', character: 'lua', position: 3, haunt: 12 }
    const players = { a: { bankrupt: false, outBy: '', position: 12 }, g: ghost, q: { ...ghost, outBy: 'surrender' } } as unknown as GameSnapshot['players']
    const scared = line(1, 'scare', 'a', 20, 12)
    const now = next({ players, log: [scared], lastScare: { seq: 8, ghost: 'g', victim: 'a', to: 'b', amount: 20, tile: 12 } })
    const acts = actsOf(game({ players }), now, 'a')
    expect(acts).toHaveLength(1)
    expect(acts[0]).toMatchObject({ line: scared, block: true, sound: 'haunt' })
    const was = extrasOf(game({ players }))
    expect(was.ghosts).toEqual([{ id: 'g', character: 'lua', tile: 12, haunting: true }])
    expect(actExtras(was, acts[0]!, game({ players }), now, 100)).toMatchObject({ act: 'scare', from: 12, scarer: 'g', start: 100 })
    expect(extrasOf(game({ players: { g: { ...ghost, haunt: -1 } } as unknown as GameSnapshot['players'] })).ghosts).toEqual([{ id: 'g', character: 'lua', tile: 3, haunting: false }])
  })
})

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

  it('CN-39/AC-17: đảo chìm diễn một cảnh, bàn giữ hình cũ tới khi đảo khuất; không coi nhà mất cấp là cảnh riêng', () => {
    const before = game({ broken: false, levels: { 6: 3 } } as Partial<GameSnapshot>)
    const now = next({ broken: true, levels: { 6: 2 }, log: [line(1, 'sink'), line(2, 'quake', 'a', 0, 6)] } as Partial<GameSnapshot>)
    const [sink, ...none] = actsOf(before, now, 'a')
    expect(none).toEqual([])
    expect(sink).toMatchObject({ omen: { kind: 'sink' }, block: true, line: { reason: 'sink' } })
    expect(sink!.hit).toBeGreaterThan(10_000)
    expect(sink!.ms).toBe(SHOW_MS.sink)
    expect(actExtras(extrasOf(before), sink!, before, now, 100).broken).toBe(false)
  })

  it('CN-39/AC-17: sóng đẩy lúc rồng phá nước, người bị đẩy còn đứng ở khe tới lúc đó; thẻ nói về mình trước', () => {
    const at = (a: number, b: number) => ({ a: { position: a }, b: { position: b } }) as unknown as GameSnapshot['players']
    const before = game({ broken: true, players: at(42, 47) })
    const now = next({ broken: true, players: at(13, 33), log: [line(1, 'spray', '', 100), line(2, 'wave', 'b', 0, 33), line(3, 'wave', 'a', 0, 13)] })
    const [spray, wave, ...none] = actsOf(before, now, 'a')
    expect(none).toEqual([])
    expect(spray).toMatchObject({ omen: { kind: 'spray' }, push: EMERGE * 1000 })
    expect(wave!.line).toMatchObject({ reason: 'wave', from: 'a' })
    expect(pushedOff(before, now)).toEqual({ a: 42, b: 47 })
  })

  it('CN-39/AC-17: bị đẩy, bị thổi, đổi chỗ thì không ai xóc; cưỡi rồng thì bay thẳng; đi bộ qua khe thì đủ tám ô mới', () => {
    const seats = (a: number, b: number) => ({ a: { position: a, credits: 0 }, b: { position: b, credits: 0 } }) as unknown as GameSnapshot['players']
    const base = { phase: 'playing', turn: 'a', broken: true, lastRoll: [], lastCard: {}, lastSignal: {}, levels: {}, owners: {} } as unknown as Partial<GameSnapshot>
    const roll = (from: Partial<GameSnapshot>, to: Partial<GameSnapshot>) => {
      const change = compare(game({ ...base, ...from }), next({ ...base, ...to }))
      return typeof change === 'object' ? change.roll : change
    }
    expect(roll({ turnStep: 'blow', players: seats(44, 20) }, { turnStep: 'end', players: seats(44, 17) })).toBeNull()
    expect(roll({ turnStep: 'swap', players: seats(45, 20) }, { turnStep: 'end', players: seats(20, 45) })).toBeNull()
    expect(roll({ turnStep: 'end', players: seats(46, 20) }, { turnStep: 'tribute', players: seats(34, 20) })).toBeNull()
    expect(roll({ turnStep: 'ride', players: seats(47, 20) }, { turnStep: 'buy', players: seats(1, 20) })).toMatchObject({ dice: null, move: { player: 'a', from: 47, walk: [], jump: 1 } })
    expect(roll({ turnStep: 'roll', players: seats(4, 20) }, { turnStep: 'end', lastRoll: [2, 2], players: seats(6, 20) })).toMatchObject({ move: { walk: [5, 40, 41, 6], jump: null } })
    expect(roll({ turnStep: 'roll', players: seats(4, 20) }, { turnStep: 'end', lastRoll: [1, 2], players: seats(24, 20) })).toMatchObject({ move: { walk: [5, 40, 41], jump: 24 } })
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
