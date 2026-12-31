import { describe, expect, it } from 'vitest'
import { ArraySchema } from '@colyseus/schema'
import { LoanState, PlayerState, newGameState } from './state'
import { decodeSave, encodeSave } from './save'
import { rentFactor } from '@benden/rules'

function player(name: string, position: number, credits: number, cards: string[] = []) {
  return new PlayerState({
    name,
    character: name === 'Kinh' ? 'lua' : 'kinh',
    picked: true,
    ready: true,
    position,
    credits,
    connected: true,
    orderRoll: 8,
    mustReroll: false,
    doubles: 0,
    signalLost: false,
    signalTries: 0,
    cards: new ArraySchema<string>(...cards),
    bankrupt: false,
    absent: false,
    bot: false,
    idle: false, scale: true, half: true, pardon: false, rainbow: true, ringFrom: 15, ringLeft: 7, haunt: 12, hauntRound: 4, scares: 2, rentIn: 1200, rentOut: 340, jailed: 2, built: 7, taken: 1, lent: 200, borrowed: 0, kind: 50, haggled: 1, given: 100, busted: 2, place: 0, outRound: 0, outBy: '',
  })
}

/** Ván theo Given của CN-10/AC-01. */
function sampleGame() {
  const state = newGameState()
  state.players.set('kinh', player('Kinh', 8, 1250, ['hen-xui-6']))
  state.players.set('muc', player('Muc', 3, 1410))
  state.phase = 'playing'
  state.turn = 'kinh'
  state.turnStep = 'debt'
  state.stateVersion = 37
  state.order.push('kinh', 'muc')
  state.lastRoll.push(3, 5)
  state.owners.set('8', 'kinh')
  state.owners.set('11', 'muc')
  state.levels.set('8', 2)
  state.festival = 8
  state.round = 21
  state.trade.id = 't1'
  state.trade.from = 'kinh'
  state.trade.to = 'muc'
  state.trade.giveTiles.push(8)
  state.trade.giveCredits = 50
  state.trade.getCards.push('troi-oi-6')
  state.trade.deadline = 2_000
  state.debt.debtor = 'kinh'
  state.debt.creditor = 'muc'
  state.debt.amount = 60
  state.debt.reason = 'rent'
  return {
    gameId: 'g1',
    state,
    decks: { henXui: { pile: ['hen-xui-1', 'hen-xui-4'], used: ['hen-xui-2'] }, troiOi: { pile: ['troi-oi-3'], used: ['troi-oi-1'] } },
    afterDebt: 'finish' as const,
    rollAgainAfterDecision: true,
    mayClimb: true,
    offers: new Map(),
    accounts: new Map([
      ['kinh', 'u-kinh'],
      ['muc', 'u-muc'],
    ]),
  }
}

it('CN-24/AC-04: khôi phục đúng vòng 31, thuê vẫn gấp đôi', () => {
  const game = sampleGame()
  game.state.round = 31
  const save = encodeSave(game)
  expect(save.saveVersion).toBe(10)
  const { round } = decodeSave(save).state
  expect(round).toBe(31)
  expect(rentFactor(round)).toBe(2)
})

describe('CN-10 bản lưu', () => {
  it('CN-10/AC-01: encodeSave rồi decodeSave cho lại đúng cả ván, gồm bộ thẻ, hội chợ, nợ, giao dịch, afterDebt', () => {
    const game = sampleGame()
    const before = game.state.toJSON()
    const data = JSON.parse(JSON.stringify(encodeSave(game)))
    // PostgreSQL `jsonb` sắp lại khoá: thứ tự ghế phải lấy từ `seatOrder`.
    data.state.players = { muc: data.state.players.muc, kinh: data.state.players.kinh }
    const back = decodeSave(data)

    const after = back.state.toJSON()
    // Khôi phục thì mọi ghế chờ người vào lại; còn lại phải giống hệt.
    expect(Object.values(after.players).every((p) => p.connected === false)).toBe(true)
    for (const p of Object.values(before.players)) p.connected = false
    expect(after).toEqual(before)
    expect(Object.keys(after.players)).toEqual(['kinh', 'muc'])
    expect(after.players.kinh?.credits).toBe(1250)
    expect(after.players.muc?.credits).toBe(1410)
    expect(after.levels['8']).toBe(2)
    expect(after.festival).toBe(8)
    expect(after.round).toBe(21)
    expect(after.debt.amount).toBe(60)
    expect(after.stateVersion).toBe(37)
    expect(back.decks).toEqual(game.decks)
    expect(back.afterDebt).toBe('finish')
    expect(back.rollAgainAfterDecision).toBe(true)
    expect(back.accounts.get('kinh')).toBe('u-kinh')
  })
})

it('CN-34/AC-10: bản lưu trước khi có giá từng ô vẫn đọc được, đề nghị đang chờ không tính tiền ô', () => {
  const save = encodeSave(sampleGame())
  save.state.trade = { ...save.state.trade, id: 't1', from: 'kinh', to: 'muc', getTiles: [8] }
  for (const key of ['givePrices', 'getPrices', 'counters']) delete (save.state.trade as Record<string, unknown>)[key]
  const { trade } = decodeSave(save).state
  expect([...trade.getTiles]).toEqual([8])
  expect([trade.givePrices.length, trade.getPrices.length, trade.counters]).toEqual([0, 0, 0])
})

it('CN-35/AC-21: sổ nợ lưu rồi mở lại còn nguyên; bản lưu trước khi có vay thì chưa ai nợ ai', () => {
  const game = sampleGame()
  const loan = { id: 'l5', lender: 'muc', borrower: 'kinh', amount: 240, due: 9, tile: 39, extended: true }
  game.state.loans.push(new LoanState(loan))
  const save = encodeSave(game)
  expect(decodeSave(save).state.loans.toJSON()).toEqual([loan])
  delete (save.state as Partial<typeof save.state>).loans
  const { state } = decodeSave(save)
  expect([state.loans.length, state.debt.broke, state.trade.kind]).toEqual([0, false, ''])
})

it('CN-36/AC-10: bản lưu trước khi có lì xì, lá chỉ mặt vẫn mở được', () => {
  const save = encodeSave(sampleGame())
  delete (save.state as Partial<typeof save.state>).lastGift
  delete (save.state.lastCard as Partial<typeof save.state.lastCard>).target
  for (const p of Object.values(save.state.players)) for (const key of ['lent', 'borrowed', 'kind', 'haggled']) delete (p as unknown as Record<string, unknown>)[key]
  const { state } = decodeSave(save)
  expect([state.lastGift.from, state.lastCard.target]).toEqual(['', ''])
  expect([...state.players.values()].map((p) => [p.lent, p.borrowed, p.kind, p.haggled])).toEqual([...state.players.values()].map(() => [0, 0, 0, 0]))
})

describe('CN-42: map Tết', () => {
  it('CN-42/AC-24: mở lại ván vòng 24 vẫn là map Tết', () => {
    const game = sampleGame()
    game.state.isle = 'tet'
    game.state.round = 24
    const { isle, round } = decodeSave(JSON.parse(JSON.stringify(encodeSave(game)))).state
    expect([isle, round]).toEqual(['tet', 24])
  })
})
