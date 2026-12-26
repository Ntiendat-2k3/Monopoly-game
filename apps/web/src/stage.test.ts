import { describe, expect, it } from 'vitest'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { actsOf, type Act } from './board/acts'
import { purseAfter, purseBefore, purseOf, stagedOf } from './stage'

const player = (credits: number, over = {}) => ({ credits, position: 5, connected: true, absent: false, bot: false, idle: false, bankrupt: false, ...over })
const line = (seq: number, reason: LogReason, from = '', to = '', amount = 0, tile = -1): LogEntry => ({ seq, from, to, amount, reason, tile })
const game = (over: object = {}) => ({ stateVersion: 7, turnStep: 'roll', lastRoll: [1, 1], owners: {}, levels: {}, debt: { debtor: '' }, pause: { reason: '' }, vote: { id: '' }, thief: { tile: 2, bag: 50, back: 0 }, drift: -1, storm: -1, log: [], players: { a: player(1000), b: player(1000) }, ...over }) as unknown as GameSnapshot

describe('CN-19: xong việc trên bàn mới hiện kết quả', () => {
  const live = game({ stateVersion: 8, turnStep: 'debt', lastRoll: [3, 4], debt: { debtor: 'a' }, owners: { 12: 'a' }, pause: { reason: 'vote' }, players: { a: player(0, { position: 12, bankrupt: true }), b: player(2000, { connected: false }) } })

  it('CN-19/AC-12: cốc còn úp thì mọi thứ như trước lần tung', () => {
    const s = stagedOf(game(), live, false)
    expect([s.lastRoll, s.turnStep, s.debt.debtor, s.owners]).toEqual([[1, 1], 'roll', '', {}])
    expect(s.players.a).toMatchObject({ credits: 1000, position: 5, bankrupt: false })
  })

  it('CN-19/AC-20: mở cốc thì chỉ thêm số vừa tung; tiền, nợ, đất chờ quân tới nơi', () => {
    const s = stagedOf(game(), live, true)
    expect(s.lastRoll).toEqual([3, 4])
    expect([s.players.a!.credits, s.players.b!.credits, s.debt.debtor, s.players.a!.bankrupt]).toEqual([1000, 1000, '', false])
  })

  it('CN-19/AC-20: tạm dừng, rớt mạng không phải kết quả nên thấy ngay', () => {
    const s = stagedOf(game(), live, false)
    expect([s.pause.reason, s.players.b!.connected]).toEqual(['vote', false])
  })

  it('CN-19/AC-21: sang vòng có trộm, rồng, bà con thì tiền đổi theo từng cảnh, cộng lại đúng số máy chủ', () => {
    const prev = game()
    const next = game({ stateVersion: 8, log: [line(1, 'thief', '', '', 0, 12), line(2, 'rob', 'a', '', 20), line(3, 'rob', 'b', '', 20), line(4, 'spray', '', '', 80), line(5, 'kin', '', 'b', 100)], players: { a: player(1060), b: player(1160) } })
    const steps: object[] = []
    actsOf(prev, next, 'a').reduce((was, act: Act) => {
      const now = purseAfter(was, act, prev, next)
      steps.push(now)
      return now
    }, purseOf(prev))
    expect(steps).toEqual([{ a: 980, b: 980 }, { a: 1060, b: 1060 }, { a: 1060, b: 1160 }])
    expect(steps.at(-1)).toEqual(purseOf(next))
  })

  it('CN-38/AC-13: góp thiếu thì người bị quắp và các nhà đã góp cùng mất tiền một lúc', () => {
    const prev = game({ turnStep: 'tribute' })
    const next = game({ stateVersion: 8, log: [line(1, 'snatch', 'a', '', 160), line(2, 'tribute', 'b', '', 80)], players: { a: player(840), b: player(920) } })
    const [act, ...none] = actsOf(prev, next, 'a')
    expect([purseAfter(purseOf(prev), act!, prev, next), none]).toEqual([{ a: 840, b: 920 }, []])
  })

  it('CN-19/AC-21: vừa vào ván thì tiền bù cho người đi sau có ngay, quà của rồng chờ phun nước', () => {
    const prev = game({ phase: 'order', players: { a: player(2500), b: player(2500) } })
    const next = game({ phase: 'playing', stateVersion: 8, log: [line(1, 'spray', '', '', 50)], players: { a: player(2550), b: player(2610) } })
    expect(purseBefore(actsOf(prev, next, 'a'), prev, next)).toEqual({ a: 2500, b: 2560 })
    expect(purseBefore([], game(), game({ players: { a: player(5), b: player(5) } }))).toEqual({ a: 1000, b: 1000 })
  })

  it('CN-19/AC-21: chuyện xảy ra giữa cảnh, còn đủ lâu để đọc thẻ báo', () => {
    const next = game({ stateVersion: 8, log: [line(1, 'thief', '', '', 0, 12), line(2, 'rob', 'a', '', 20), line(3, 'spray', '', '', 80), line(4, 'storm', 'a', '', 0, 6), line(5, 'drift-in', '', '', 0, 8)] })
    for (const act of actsOf(game(), next, 'a')) {
      expect(act.hit, act.line.reason).toBeGreaterThan(1000)
      expect(act.ms - act.hit!, act.line.reason).toBeGreaterThanOrEqual(2400)
    }
  })
})
