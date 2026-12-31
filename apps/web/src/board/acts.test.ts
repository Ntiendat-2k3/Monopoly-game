import { describe, expect, it } from 'vitest'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { advance } from '@benden/rules'
import { actExtras, actsOf, extrasOf, pushedOff } from './acts'
import { EMERGE } from './lake'
import { compare, type Roll } from './motion'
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
    const before = game({ isle: '', levels: { 6: 3 } } as Partial<GameSnapshot>)
    const now = next({ isle: 'broken', levels: { 6: 2 }, log: [line(1, 'sink'), line(2, 'quake', 'a', 0, 6)] } as Partial<GameSnapshot>)
    const [sink, ...none] = actsOf(before, now, 'a')
    expect(none).toEqual([])
    expect(sink).toMatchObject({ omen: { kind: 'sink' }, block: true, line: { reason: 'sink' } })
    expect(sink!.hit).toBeGreaterThan(10_000)
    expect(sink!.ms).toBe(SHOW_MS.sink)
    expect(actExtras(extrasOf(before), sink!, before, now, 100).isle).toBe('')
  })

  it('CN-39/AC-17: sóng đẩy lúc rồng phá nước, người bị đẩy còn đứng ở khe tới lúc đó; thẻ nói về mình trước', () => {
    const at = (a: number, b: number) => ({ a: { position: a }, b: { position: b } }) as unknown as GameSnapshot['players']
    const before = game({ isle: 'broken', players: at(42, 47) })
    const now = next({ isle: 'broken', players: at(13, 33), log: [line(1, 'spray', '', 100), line(2, 'wave', 'b', 0, 33), line(3, 'wave', 'a', 0, 13)] })
    const [spray, wave, ...none] = actsOf(before, now, 'a')
    expect(none).toEqual([])
    expect(spray).toMatchObject({ omen: { kind: 'spray' }, push: EMERGE * 1000 })
    expect(wave!.line).toMatchObject({ reason: 'wave', from: 'a' })
    expect(pushedOff(before, now)).toEqual({ a: 42, b: 47 })
  })

  it('CN-39/AC-29: nước dâng diễn sau rồng và sóng; bàn còn khô tới lúc đó', () => {
    const seats = (a: number) => ({ a: { position: a }, b: { position: 3 } }) as unknown as GameSnapshot['players']
    const before = game({ isle: 'broken', flood: 1, players: seats(42) })
    const now = next({ isle: 'broken', flood: 2, players: seats(13), log: [line(1, 'spray', '', 500), line(2, 'wave', 'a', 0, 13), line(3, 'flood', '', 0, 16)] })
    const acts = actsOf(before, now, 'a')
    expect(acts.map((a) => a.line.reason)).toEqual(['spray', 'wave', 'flood'])
    const was = actExtras(extrasOf(before), acts[0]!, before, now, 100)
    expect(was.flood).toBe(1)
    expect(actExtras(was, acts[2]!, before, now, 200).flood).toBe(2)
  })

  it('CN-39/AC-17: bị đẩy, bị thổi, đổi chỗ thì không ai xóc; cưỡi rồng thì bay thẳng; đi bộ qua khe thì đủ tám ô mới', () => {
    const seats = (a: number, b: number) => ({ a: { position: a, credits: 0 }, b: { position: b, credits: 0 } }) as unknown as GameSnapshot['players']
    const base = { phase: 'playing', turn: 'a', isle: 'broken', lastRoll: [], lastCard: {}, lastSignal: {}, levels: {}, owners: {} } as unknown as Partial<GameSnapshot>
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

describe('CN-41: đảo bay thánh quang', () => {
  const sky = { cracks: 0, hatched: 0, side: 1, home: -1, eclipse: 0, last: -1, locks: {} }
  const seat = (position: number, more = {}) => ({ position, credits: 500, ringFrom: -1, ringLeft: 0, bankrupt: false, outBy: '', ...more })
  const seats = (a: number, b: number, more = {}) => ({ a: seat(a, more), b: seat(b) }) as unknown as GameSnapshot['players']
  const base = { phase: 'playing', turn: 'a', order: ['a', 'b'], isle: 'sky', sky, round: 25, lastRoll: [], lastCard: {}, lastSignal: {}, lastTrade: {}, levels: {}, owners: {} } as unknown as Partial<GameSnapshot>
  const roll = (from: Partial<GameSnapshot>, to: Partial<GameSnapshot>) => {
    const change = compare(game({ ...base, ...from }), next({ ...base, ...to }))
    return typeof change === 'object' ? change.roll : change
  }

  it('CN-41/AC-17: đảo bay lên là một cảnh chặn lượt, bàn giữ hình cũ và nhà cũ tới giữa cảnh', () => {
    const before = game({ ...base, isle: '', turnStep: 'isle', round: 21 })
    const now = next({ ...base, turnStep: 'roll', round: 21, log: [line(1, 'lift')] })
    const [lift, ...none] = actsOf(before, now, 'a')
    expect(none).toEqual([])
    expect(lift).toMatchObject({ omen: { kind: 'lift' }, block: true, ms: SHOW_MS.lift })
    expect(lift!.hit).toBeGreaterThan(10_000)
    expect(actExtras(extrasOf(before), lift!, before, now, 100).isle).toBe('')
    expect(extrasOf(now)).toMatchObject({ isle: 'sky', sky: { side: 1 } })
    expect(roll({ isle: '', turnStep: 'isle', players: seats(3, 20) }, { turnStep: 'roll', players: seats(3, 20) })).toBeNull()
  })

  it('CN-41/AC-17: rồng thưởng, trứng nở, rồng con ăn, đậu lên nhà: mỗi việc một cảnh, theo thứ tự', () => {
    const before = game({ ...base, sky: { ...sky, cracks: 2 }, players: seats(3, 57) })
    const now = next({ ...base, players: seats(3, 57), turnStep: 'roll', sky: { ...sky, side: 2, cracks: 3, hatched: 30 }, log: [line(1, 'spray', '', 100), line(2, 'hatch')] })
    const [spray, hatch, ...none] = actsOf(before, now, 'a')
    expect(none).toEqual([])
    // Rồng không ở dưới hồ nữa: bay một vòng thả tiền xuống chỗ từng người.
    expect(spray!.omen).toEqual({ kind: 'fly', gift: true, side: 2, tiles: [3, 57] })
    expect(hatch).toMatchObject({ omen: { kind: 'hatch' }, block: true })
    expect(actExtras(extrasOf(before), spray!, before, now, 100).sky).toMatchObject({ side: 2, cracks: 2, hatched: 0 })

    const grown = { ...sky, cracks: 3, hatched: 30 }
    const round = next({ ...base, players: seats(3, 20), sky: { ...grown, home: 6 }, log: [line(1, 'feed', 'a', 50), line(2, 'feed', 'b', 50), line(3, 'perch', '', 0, 6)] })
    const [feed, perch] = actsOf(game({ ...base, players: seats(3, 20), sky: grown }), round, 'b')
    expect(feed).toMatchObject({ line: { from: 'b' }, omen: { kind: 'feed' } })
    expect(perch!.omen).toEqual({ kind: 'perch', tile: 6, first: true })
  })

  it('CN-41/AC-17: đòi cống trên trời thì rồng gầm, góp xong mới bay thu; không ai chờ rồng lên từ hồ', () => {
    const paying = next({ ...base, turnStep: 'tribute', players: seats(3, 20) })
    expect(actsOf(game({ ...base, players: seats(3, 20) }), paying, 'a').map((x) => x.omen)).toEqual([{ kind: 'rear' }])
    const paid = next({ ...base, turnStep: 'roll', players: seats(3, 20), log: [line(1, 'tribute', 'a', 90), line(2, 'tribute', 'b', 90)] })
    expect(actsOf(game({ ...base, turnStep: 'tribute', players: seats(3, 20) }), paid, 'a').map((x) => x.omen?.kind)).toEqual(['fly'])
  })

  it('CN-41/AC-17: Gió Lành thổi thì ai cũng đứng ở chỗ cũ tới lúc gió tới; người vừa đi vào ô gió chỉ đi tới ô gió', () => {
    const from = { turnStep: 'roll' as const, players: seats(12, 20) }
    // Kính ở 12 tung 8: tới ô mây Gió Lành (51), gió đưa thêm 3 ô.
    const at = advance(51, 3, 'sky').position
    const to = { turnStep: 'end' as const, lastRoll: [3, 5], players: seats(at, 23), log: [line(1, 'wind', 'a', 0, at), line(2, 'wind', 'b', 0, 23)] }
    const moved = roll(from, to)
    expect(moved).toMatchObject({ dice: [3, 5], move: { player: 'a', from: 12, jump: null } })
    expect((moved as Roll).move!.walk.at(-1)).toBe(51)
    const [before, now] = [game({ ...base, ...from }), next({ ...base, ...to })]
    expect(pushedOff(before, now)).toEqual({ a: 51, b: 20 })
    expect(actsOf(before, now, 'a')).toHaveLength(1)
  })

  it('CN-41/AC-17: bị Sao Băng kéo thì không ai xóc, người bị kéo còn đứng ở ô cũ lúc cảnh bắt đầu', () => {
    const pulled = { ...line(1, 'comet', 'a', 0, 6), to: 'b' }
    const from = { turnStep: 'comet' as const, players: seats(57, 33) }
    const to = { turnStep: 'end' as const, players: seats(57, 6), log: [pulled] }
    expect(roll(from, to)).toBeNull()
    expect(pushedOff(game({ ...base, ...from }), next({ ...base, ...to }))).toEqual({ b: 33 })
  })

  it('CN-41/AC-17: đi trong vòng sen, hết vòng hay ra đôi thì xuống bến; Cầu Vồng đi bộ mà không xóc', () => {
    const ring = { ringFrom: 5, ringLeft: 12 }
    expect(roll({ turnStep: 'roll', players: seats(59, 20, ring) }, { turnStep: 'end', lastRoll: [1, 2], players: seats(62, 20, { ringFrom: 5, ringLeft: 9 }) })).toMatchObject({ move: { from: 59, walk: [60, 61, 62], jump: null } })
    expect(roll({ turnStep: 'roll', players: seats(66, 20, { ringFrom: 5, ringLeft: 3 }) }, { turnStep: 'end', lastRoll: [1, 4], players: seats(5, 20) })).toMatchObject({ move: { from: 66, walk: [67, 56, 57], jump: 5 } })
    expect(roll({ turnStep: 'roll', players: seats(59, 20, ring) }, { turnStep: 'roll', lastRoll: [2, 2], players: seats(5, 20) })).toMatchObject({ move: { from: 59, walk: [], jump: 5 } })
    expect(roll({ turnStep: 'steer', players: seats(1, 20) }, { turnStep: 'buy', players: seats(6, 20) })).toMatchObject({ dice: null, move: { from: 1, walk: [2, 3, 4, 5, 6], jump: null } })
    expect(roll({ turnStep: 'climb', players: seats(5, 20) }, { turnStep: 'end', players: seats(59, 20, ring) })).toMatchObject({ dice: null, move: { from: 5, walk: [], jump: 59 } })
  })
})

describe('CN-42: map Tết', () => {
  const tet = (round: number, over: Partial<GameSnapshot> = {}) => ({ isle: 'tet', round, players: { a: { position: 6 }, b: { position: 20 }, c: { position: 9, bankrupt: true } }, ...over }) as unknown as Partial<GameSnapshot>
  const scene = (round: number, log: LogEntry[]) => {
    const [before, now] = [game(tet(round - 1)), next(tet(round, { log }))]
    const acts = actsOf(before, now, 'b')
    return { acts, names: acts.map((x) => x.line.reason), after: (i: number) => actExtras(extrasOf(before), acts[i]!, before, now, 100) }
  }

  it('CN-42/AC-16: xếp lại bàn diễn trước, bàn giữ hình cũ tới lúc các ô bay lên', () => {
    const [before, now] = [game({ isle: '', round: 21 } as Partial<GameSnapshot>), next(tet(21, { log: [line(1, 'tet')] }))]
    const [feast, ...none] = actsOf(before, now, 'a')
    expect(none).toEqual([])
    expect(feast).toMatchObject({ line: { reason: 'tet' }, block: true, hit: 1900, ms: 9000, omen: { kind: 'feast' } })
    expect(actExtras(extrasOf(before), feast!, before, now, 100)).toMatchObject({ isle: '', day: 0 })
  })

  it('CN-42/AC-16: vòng 22 góp tiền xong đèn mới treo; vòng 23 pháo hoa rồi tiền mới cộng', () => {
    const lit = scene(22, [line(1, 'lanterns', 'a', 50), line(2, 'lanterns', 'b', 30), line(3, 'drift-in', '', 0, 8)])
    expect(lit.names).toEqual(['lanterns', 'drift-in'])
    expect(lit.acts[0]).toMatchObject({ line: { from: 'b', amount: 30 }, hit: 1200, dawn: 2600, omen: { kind: 'lanterns', tiles: [6, 20] } })
    expect(lit.after(0).day).toBe(21)

    const eve = scene(23, [line(1, 'new-year', '', 500)])
    expect(eve.names).toEqual(['new-year'])
    expect(eve.acts[0]).toMatchObject({ hit: 4500, ms: 8000, omen: { kind: 'new-year', tiles: [6, 20] } })
    expect(eve.after(0).day).toBe(23)
  })

  it('CN-42/AC-16: vòng 24 sang mùng Một, lân tới nhà rồi chủ mới mất tiền, sau cùng là lì xì; ngày không đổi thì không có cảnh ngày mới', () => {
    const log = [line(1, 'lion', 'a', 20, 6), { ...line(2, 'lucky', '', 50), to: 'b' }]
    const first = scene(24, log)
    expect(first.names).toEqual(['tet', 'lion', 'lucky'])
    expect(first.acts.map((x) => x.omen)).toEqual([{ kind: 'day', round: 24 }, { kind: 'lion', tile: 6 }, { kind: 'lucky', tile: 20 }])
    expect(first.acts[1]!.hit).toBe(2500)
    expect(first.after(0).day).toBe(24)
    expect(scene(29, log).names).toEqual(['lion', 'lucky'])
  })

  it('CN-42/AC-16: lỡ trạng thái hay tung giữa cảnh thì bàn về thẳng ngày hiện tại', () => {
    expect(extrasOf(game(tet(24)))).toMatchObject({ isle: 'tet', day: 24 })
    expect(extrasOf(game({ isle: 'sky', round: 24 } as Partial<GameSnapshot>)).day).toBe(0)
    expect(actsOf(game(tet(22)), next({ ...tet(24), stateVersion: 9 }), 'a')).toEqual([])
  })
})
