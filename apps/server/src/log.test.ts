import { describe, expect, it } from 'vitest'
import { addLog } from './log'
import { decodeSave, encodeSave, readableSave } from './save'
import { newGameState } from './state'

const pay = { from: 'kinh', to: 'muc', amount: 4, reason: 'rent' as const, tile: 2 }
const wrap = (state: ReturnType<typeof newGameState>) => ({
  gameId: 'g1', state, deck: { pile: [], used: [] }, bids: new Map(), afterDebt: null, rollAgainAfterDecision: false, accounts: new Map(),
})

describe('CN-15 nhật ký', () => {
  it('CN-15/AC-04: giữ 100 dòng gần nhất, lưu rồi dựng lại giống hệt; bản lưu 4 có nhật ký rỗng', () => {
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

    expect(readableSave(4)).toBe(true)
    save.saveVersion = 4
    delete save.state.log
    expect(decodeSave(save).state.toJSON().log).toEqual([])
  })
})
