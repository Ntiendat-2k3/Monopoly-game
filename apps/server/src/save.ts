import { ArraySchema, MapSchema } from '@colyseus/schema'
import type { Deck } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { PlayerState, newGameState, type AfterDebt, type GameState } from './state'

/** Dạng bản lưu; đổi cấu trúc `SaveData` thì tăng số này (ván lưu bằng bản khác không khôi phục). */
export const SAVE_VERSION = 1

/** Cả ván, gồm phần chỉ máy chủ giữ (BR-07). Không bao giờ gửi cho trình duyệt. */
export type SaveData = {
  saveVersion: number
  gameId: string
  state: GameSnapshot
  deck: Deck
  /** Giá kín vòng đấu giá đang chạy; 0 là bỏ qua. */
  bids: Record<string, number>
  afterDebt: AfterDebt | null
  rollAgainAfterDecision: boolean
}

/** Phần ván phòng giữ ngoài state công khai. */
export type ServerOnly = {
  deck: Deck
  bids: Map<string, number>
  afterDebt: AfterDebt | null
  rollAgainAfterDecision: boolean
}

export function encodeSave(input: { gameId: string; state: GameState } & ServerOnly): SaveData {
  return {
    saveVersion: SAVE_VERSION,
    gameId: input.gameId,
    state: structuredClone(input.state.toJSON() as GameSnapshot),
    deck: { pile: [...input.deck.pile], used: [...input.deck.used] },
    bids: Object.fromEntries(input.bids),
    afterDebt: input.afterDebt === null || input.afterDebt === 'finish' ? input.afterDebt : { ...input.afterDebt },
    rollAgainAfterDecision: input.rollAgainAfterDecision,
  }
}

export function decodeSave(data: SaveData): { state: GameState } & ServerOnly {
  return {
    state: stateFromSnapshot(data.state),
    deck: { pile: [...data.deck.pile], used: [...data.deck.used] },
    bids: new Map(Object.entries(data.bids)),
    afterDebt: data.afterDebt,
    rollAgainAfterDecision: data.rollAgainAfterDecision,
  }
}

/** Dựng state mới từ bản chụp; mọi ghế ở trạng thái mất kết nối (chờ người vào lại). */
export function stateFromSnapshot(s: GameSnapshot): GameState {
  const state = newGameState()
  applySnapshot(state, s)
  state.players.forEach((p) => (p.connected = false))
  return state
}

type Plain = Record<string, unknown>

function fillArray(target: ArraySchema<unknown>, items: unknown[]) {
  target.clear()
  target.push(...items)
}

function fillMap(target: MapSchema<unknown>, items: Plain) {
  target.clear()
  for (const [k, v] of Object.entries(items)) target.set(k, v)
}

/** Chép trường của một ref phẳng (chỉ số, chữ, mảng, map giá trị đơn). */
function assignFlat(target: Plain, src: Plain) {
  for (const [k, v] of Object.entries(src)) {
    const cur = target[k]
    if (cur instanceof ArraySchema) fillArray(cur, v as unknown[])
    else if (cur instanceof MapSchema) fillMap(cur, v as Plain)
    else target[k] = v
  }
}

/** Ghi đè `target` bằng bản chụp `s`, giữ nguyên đối tượng state (để hoàn tác tại chỗ). */
export function applySnapshot(target: GameState, s: GameSnapshot) {
  const t = target as unknown as Plain
  for (const [k, v] of Object.entries(s as unknown as Plain)) {
    if (k === 'players') continue
    const cur = t[k]
    if (cur instanceof ArraySchema) fillArray(cur, v as unknown[])
    else if (cur instanceof MapSchema) fillMap(cur, v as Plain)
    else if (cur !== null && typeof cur === 'object') assignFlat(cur as Plain, v as Plain)
    else t[k] = v
  }
  target.players.clear()
  for (const [id, p] of Object.entries(s.players)) {
    const { cards, ...rest } = p
    const player = new PlayerState({ ...rest, cards: new ArraySchema<string>(...cards) })
    target.players.set(id, player)
  }
}
