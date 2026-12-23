import { describe, expect, it } from 'vitest'
import { ArraySchema } from '@colyseus/schema'
import { PlayerState, newGameState } from './state'
import { PROTOCOL_VERSION } from '@benden/protocol'
import { SAVE_VERSION, decodeSave, encodeSave, readableSave } from './save'
import type { EconomyStats } from './economy'

function player(name: string, position: number, credits: number, cards: string[] = []) {
  return new PlayerState({
    name,
    character: name === 'Kinh' ? 'lua' : 'kinh',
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
  })
}

/** Ván theo Given của CN-10/AC-01. */
function sampleGame() {
  const state = newGameState()
  state.players.set('kinh', player('Kinh', 8, 1250, ['pass-1']))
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
  state.mortgaged.set('11', true)
  state.bank.houses = 30
  state.auction.id = 'a1'
  state.auction.tile = 6
  state.auction.round = 1
  state.auction.deadline = 1_000
  state.auction.bidders.push('kinh', 'muc')
  state.auction.submitted.push('muc')
  state.auction.priority.push('muc', 'kinh')
  state.lastAuction.bids.set('kinh', 40)
  state.trade.id = 't1'
  state.trade.from = 'kinh'
  state.trade.to = 'muc'
  state.trade.giveTiles.push(8)
  state.trade.giveCredits = 50
  state.trade.getCards.push('pass-2')
  state.trade.deadline = 2_000
  state.debt.debtor = 'kinh'
  state.debt.creditor = 'muc'
  state.debt.amount = 60
  state.debt.reason = 'rent'
  return {
    gameId: 'g1',
    state,
    deck: { pile: ['pay-1', 'move-2', 'pass-2', 'pay-2'], used: ['move-1', 'pass-1'] },
    bids: new Map([['muc', 120]]),
    afterDebt: 'finish' as const,
    rollAgainAfterDecision: true,
    accounts: new Map([
      ['kinh', 'u-kinh'],
      ['muc', 'u-muc'],
    ]),
  }
}

it('CN-24/AC-04: khôi phục đúng số vòng; bản lưu cũ lấy ở chỉ số kinh tế, không có thì vòng 1', () => {
  const game = sampleGame()
  game.state.round = 31
  const save = encodeSave(game)
  expect(decodeSave(save).state.round).toBe(31)

  const { round: _r, ...oldState } = save.state
  const current: EconomyStats = { fromStart: true, turns: 23, round: 12, ownerChanges: [], money: [], firstOutTurn: 0 }
  const old = { ...save, saveVersion: 7, state: oldState as typeof save.state }
  expect(readableSave(7)).toBe(true)
  expect(decodeSave({ ...old, economy: { current, finished: [] } }).state.round).toBe(12)
  expect(decodeSave({ ...old, saveVersion: 5 }).state.round).toBe(1)
})

describe('CN-10 bản lưu', () => {
  it('CN-10/AC-01: encodeSave rồi decodeSave cho lại đúng cả ván, gồm bộ thẻ, giá kín, nợ, giao dịch, afterDebt', () => {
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
    expect(after.mortgaged['11']).toBe(true)
    expect(after.debt.amount).toBe(60)
    expect(after.stateVersion).toBe(37)
    expect(back.deck).toEqual(game.deck)
    expect(back.bids.get('muc')).toBe(120)
    expect(back.afterDebt).toBe('finish')
    expect(back.rollAgainAfterDecision).toBe(true)
    expect(back.accounts.get('kinh')).toBe('u-kinh')
  })

  it('CN-12/AC-21: bản lưu 3 (chưa có tạm dừng) vẫn khôi phục được, bản 2 thì không', () => {
    expect([SAVE_VERSION, 3, 2].map(readableSave)).toEqual([true, true, false])
    const old = JSON.parse(JSON.stringify(encodeSave(sampleGame())))
    old.saveVersion = 3
    old.state.protocolVersion = 12
    delete old.state.pause
    delete old.state.vote
    delete old.state.lastBankrupt.reason
    for (const p of Object.values<Record<string, unknown>>(old.state.players)) {
      delete p.absent
      delete p.bot
    }

    const s = decodeSave(old).state.toJSON()
    expect(s.pause).toEqual({ reason: '', auctionLeft: 0, tradeLeft: 0 })
    expect(s.vote).toEqual({ id: '', kind: '', by: '', target: '', agreed: [] })
    expect(Object.values(s.players).map((p) => p.absent)).toEqual([false, false])
    expect(Object.values(s.players).map((p) => p.bot)).toEqual([false, false])
    expect(s.protocolVersion).toBe(PROTOCOL_VERSION)
    expect(s.stateVersion).toBe(37)
    expect(s.players.kinh?.credits).toBe(1250)
  })
})
