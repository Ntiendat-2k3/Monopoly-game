import { describe, expect, it } from 'vitest'
import { newPlayer, resetToLobby } from './lobby'
import { newGameState } from './state'

describe('CN-20 dựng lại phòng chờ', () => {
  it('CN-20/AC-05: ván đã kết thúc về phòng chờ, giữ ghế và nhân vật, mọi thứ khác về đầu ván', () => {
    const state = newGameState()
    const kinh = newPlayer({ name: 'Kinh', character: 'lua', connected: true })
    Object.assign(kinh, { ready: true, position: 8, credits: 3120, orderRoll: 9 })
    kinh.cards.push('pass-1')
    const muc = newPlayer({ name: 'Muc', character: 'kinh', connected: false })
    Object.assign(muc, { ready: true, position: 11, credits: 0, orderRoll: 5, bankrupt: true })
    state.players.set('s2', kinh)
    state.players.set('s1', muc)
    state.phase = 'ended'
    state.turnStep = 'end'
    state.turn = 's2'
    state.winner = 's2'
    state.stateVersion = 90
    state.order.push('s2')
    state.lastRoll.push(3, 5)
    state.owners.set('8', 's2')
    state.levels.set('8', 2)
    state.mortgaged.set('11', true)
    state.bank.houses = 30
    state.lastAuction.tile = 8
    state.lastAuction.bids.set('s2', 40)
    state.lastRent.tile = 8
    state.lastBankrupt.player = 's1'
    state.pause.reason = 'saved'
    state.vote.id = 'v1'
    state.vote.agreed.push('s2')

    resetToLobby(state)

    // Mọi thứ ngoài ghế và số phiên bản giống hệt một phòng vừa mở.
    const { players, stateVersion, ...rest } = state.toJSON()
    const { players: _p, stateVersion: _v, ...fresh } = newGameState().toJSON()
    expect(rest).toEqual(fresh)
    expect(rest).toMatchObject({ phase: 'lobby', winner: '', bank: { houses: 32, hotels: 12 }, owners: {}, levels: {}, mortgaged: {} })
    expect(stateVersion).toBe(91)

    const start = { ready: false, position: 0, credits: 1500, orderRoll: 0, cards: [], bankrupt: false }
    expect([...state.players.keys()]).toEqual(['s2', 's1'])
    expect(players).toMatchObject({
      s2: { name: 'Kinh', character: 'lua', connected: true, ...start },
      s1: { name: 'Muc', character: 'kinh', connected: false, ...start },
    })
  })

  it('CN-24/AC-09: ván mới thì số vòng về 0', () => {
    const state = newGameState()
    state.phase = 'ended'
    state.round = 31
    resetToLobby(state)
    expect(state.round).toBe(0)
  })
})
