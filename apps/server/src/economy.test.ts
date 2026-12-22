import { expect, it } from 'vitest'
import type { GameSnapshot } from '@benden/protocol'
import { trackEconomy, type EconomyStats } from './economy'

type Seat = { credits: number; bankrupt?: boolean }

function state(turn: string, a: Seat, b: Seat, owners: Record<string, string> = {}, phase = 'playing'): GameSnapshot {
  const players = { a: { bankrupt: false, ...a }, b: { bankrupt: false, ...b } }
  const order = ['a', 'b'].filter((id) => !players[id as 'a' | 'b'].bankrupt)
  return { phase, turn, order, owners, players } as unknown as GameSnapshot
}

it('CN-17/AC-02: đếm lượt, vòng đổi chủ đất, tiền lưu hành, lượt có người đầu tiên bị loại', () => {
  const start = state('a', { credits: 1500 }, { credits: 1500 })
  const bought = state('a', { credits: 1400 }, { credits: 1500 }, { 1: 'a' })
  const steps = [start, bought]
  // Hết vòng 1 đến vòng 3, rồi A xong lượt của vòng 4.
  for (let i = 0; i < 7; i++) steps.push(state(i % 2 === 0 ? 'b' : 'a', { credits: 1400 }, { credits: 1500 }, { 1: 'a' }))
  steps.push(state('b', { credits: 1400 }, { credits: 1300 }, { 1: 'a', 2: 'b' }))
  steps.push(state('a', { credits: 1400 }, { credits: 1300 }, { 1: 'a', 2: 'b' }))
  steps.push(state('b', { credits: 1400 }, { credits: 1300 }, { 1: 'a', 2: 'b' }))
  // B phá sản với ngân hàng: lô 2 về vô chủ, không tính là đổi chủ.
  steps.push(state('a', { credits: 1450 }, { credits: 0, bankrupt: true }, { 1: 'a' }, 'ended'))

  let stats: EconomyStats | null = null
  steps.forEach((s, i) => (stats = trackEconomy(stats, steps[i - 1] ?? null, s)))
  expect(stats).toEqual({
    fromStart: true,
    turns: 10,
    round: 5,
    ownerChanges: [1, 4],
    money: [3000, 2900, 2900, 2900, 2700, 1450],
    firstOutTurn: 10,
  })
})
