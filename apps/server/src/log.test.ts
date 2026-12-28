import { describe, expect, it } from 'vitest'
import { addLog } from './log'
import { decodeSave, encodeSave } from './save'
import { newGameState } from './state'

const pay = { from: 'kinh', to: 'muc', amount: 4, reason: 'rent' as const, tile: 2 }
const wrap = (state: ReturnType<typeof newGameState>) => ({
  gameId: 'g1', state, decks: { henXui: { pile: [], used: [] }, troiOi: { pile: [], used: [] } }, afterDebt: null, rollAgainAfterDecision: false, mayClimb: false, offers: new Map(), accounts: new Map(),
})

describe('CN-15 nhật ký', () => {
  it('CN-15/AC-04: giữ 100 dòng gần nhất, lưu rồi dựng lại giống hệt', () => {
    const state = newGameState()
    for (let i = 0; i < 100; i++) addLog(state, pay)
    expect(state.log[99]?.seq).toBe(100)
    addLog(state, { ...pay, amount: 9 })
    const lines = state.toJSON().log
    expect(lines).toHaveLength(100)
    expect(lines[0]?.seq).toBe(2)
    expect(lines[99]).toEqual({ ...pay, amount: 9, seq: 101 })

    const save = JSON.parse(JSON.stringify(encodeSave(wrap(state))))
    expect(decodeSave(save).state.toJSON().log).toEqual(lines)
  })
})
