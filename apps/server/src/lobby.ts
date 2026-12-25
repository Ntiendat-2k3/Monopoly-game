import { ArraySchema } from '@colyseus/schema'
import { START_CREDITS } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { applySnapshot } from './save'
import { NO_TALLY, PlayerState, newGameState, type GameState } from './state'

/** Ghế ở đầu ván: đủ tiền, ô 00, chưa sẵn sàng. */
export function newPlayer(p: { name: string; character: string; connected: boolean; picked?: boolean }): PlayerState {
  return new PlayerState({
    ...p,
    picked: p.picked ?? false,
    ready: false,
    position: 0,
    credits: START_CREDITS,
    orderRoll: 0,
    mustReroll: false,
    doubles: 0,
    signalLost: false,
    signalTries: 0,
    cards: new ArraySchema<string>(),
    bankrupt: false,
    absent: false,
    bot: false,
    idle: false,
    ...NO_TALLY,
  })
}

/**
 * Đưa phòng về phòng chờ (BR-CN20-04): giữ ghế, tên, nhân vật, kết nối; mọi thứ khác về đầu ván.
 * `stateVersion` đi tiếp, để lệnh của ván cũ không khớp ván mới.
 */
export function resetToLobby(state: GameState) {
  const seats = [...state.players.entries()].map(
    ([id, { name, character, connected, picked }]) => [id, newPlayer({ name, character, connected, picked }).toJSON()] as const,
  )
  const fresh = newGameState().toJSON() as GameSnapshot
  const players = Object.fromEntries(seats) as GameSnapshot['players']
  applySnapshot(state, { ...fresh, stateVersion: state.stateVersion + 1, players }, seats.map(([id]) => id))
}
