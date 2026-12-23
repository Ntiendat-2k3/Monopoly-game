import { ArraySchema, MapSchema } from '@colyseus/schema'
import type { Deck } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import type { EconomyLog } from './economy'
import { LogState, PlayerState, newGameState, type AfterDebt, type GameState } from './state'

/** Dạng bản lưu; đổi cấu trúc `SaveData` thì tăng số này. */
export const SAVE_VERSION = 8

/** Bản lưu đọc được: bản hiện tại, bản 7 (trước CN-24), bản 6 (trước CN-13), bản 5 (trước CN-17), bản 4 (trước CN-15) và bản 3 (trước CN-12), vì trường thiếu lấy giá trị ban đầu. */
export function readableSave(version: number): boolean {
  return version >= 3 && version <= SAVE_VERSION
}

/** Cả ván, gồm phần chỉ máy chủ giữ (BR-07). Không bao giờ gửi cho trình duyệt. */
export type SaveData = {
  saveVersion: number
  gameId: string
  state: GameSnapshot
  /** Thứ tự ghế (thứ tự vào phòng): PostgreSQL `jsonb` không giữ thứ tự khoá của `state.players`. */
  seatOrder: string[]
  deck: Deck
  /** Giá kín vòng đấu giá đang chạy; 0 là bỏ qua. */
  bids: Record<string, number>
  afterDebt: AfterDebt | null
  rollAgainAfterDecision: boolean
  /** Ghế → tài khoản (CN-11, từ bản 2). */
  accounts: Record<string, string>
  /** Chỉ số kinh tế (CN-17, từ bản 6). */
  economy?: EconomyLog
}

/** Số vòng của bản lưu; bản trước CN-24 chưa có thì lấy ở chỉ số kinh tế, không có nữa thì đếm từ 1 (BR-CN24-04). */
export function savedRound(save: Pick<SaveData, 'economy'> & { state: Partial<GameSnapshot> }): number {
  return save.state.round ?? save.economy?.current?.round ?? 1
}

/** Phần ván phòng giữ ngoài state công khai. */
export type ServerOnly = {
  deck: Deck
  bids: Map<string, number>
  afterDebt: AfterDebt | null
  rollAgainAfterDecision: boolean
  accounts: Map<string, string>
}

export function encodeSave(input: { gameId: string; state: GameState } & ServerOnly): SaveData {
  return {
    saveVersion: SAVE_VERSION,
    gameId: input.gameId,
    state: structuredClone(input.state.toJSON() as GameSnapshot),
    seatOrder: [...input.state.players.keys()],
    deck: { pile: [...input.deck.pile], used: [...input.deck.used] },
    bids: Object.fromEntries(input.bids),
    afterDebt: input.afterDebt === null || input.afterDebt === 'finish' ? input.afterDebt : { ...input.afterDebt },
    rollAgainAfterDecision: input.rollAgainAfterDecision,
    accounts: Object.fromEntries(input.accounts),
  }
}

export function decodeSave(data: SaveData): { state: GameState } & ServerOnly {
  const state = stateFromSnapshot(data.state, data.seatOrder)
  state.round = savedRound(data)
  return {
    state,
    deck: { pile: [...data.deck.pile], used: [...data.deck.used] },
    bids: new Map(Object.entries(data.bids)),
    afterDebt: data.afterDebt,
    rollAgainAfterDecision: data.rollAgainAfterDecision,
    accounts: new Map(Object.entries(data.accounts)),
  }
}

/** Dựng state mới từ bản chụp; mọi ghế ở trạng thái mất kết nối (chờ người vào lại). */
export function stateFromSnapshot(s: GameSnapshot, seatOrder: readonly string[] = []): GameState {
  const state = newGameState()
  applySnapshot(state, s, seatOrder)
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
export function applySnapshot(target: GameState, s: GameSnapshot, seatOrder: readonly string[] = []) {
  const t = target as unknown as Plain
  for (const [k, v] of Object.entries(s as unknown as Plain)) {
    // Bản lưu cũ mang số giao thức cũ; state luôn theo máy chủ đang chạy.
    if (k === 'players' || k === 'log' || k === 'protocolVersion') continue
    const cur = t[k]
    if (cur instanceof ArraySchema) fillArray(cur, v as unknown[])
    else if (cur instanceof MapSchema) fillMap(cur, v as Plain)
    else if (cur !== null && typeof cur === 'object') assignFlat(cur as Plain, v as Plain)
    else t[k] = v
  }
  // Mảng đối tượng phải dựng lại từng dòng; bản lưu trước CN-15 chưa có nhật ký.
  target.log.clear()
  for (const line of s.log ?? []) target.log.push(new LogState(line))
  target.players.clear()
  const ids = [...seatOrder.filter((id) => id in s.players), ...Object.keys(s.players).filter((id) => !seatOrder.includes(id))]
  for (const id of ids) {
    const p = s.players[id]!
    const { cards, ...rest } = p
    const player = new PlayerState({ ...rest, absent: rest.absent ?? false, bot: rest.bot ?? false, cards: new ArraySchema<string>(...cards) })
    target.players.set(id, player)
  }
}
