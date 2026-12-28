import { ArraySchema, MapSchema } from '@colyseus/schema'
import type { Decks } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import type { EconomyLog } from './economy'
import { LoanState, LogState, NO_TALLY, PlayerState, newGameState, type AfterDebt, type GameState } from './state'

/** Dạng bản lưu; đổi cấu trúc `SaveData` thì tăng số này. */
export const SAVE_VERSION = 10

/** Bản lưu đọc được: từ bản 9, bàn 40 ô. Ván bàn 24 ô không dựng lại được, dòng lưu vẫn giữ (CN-26/AC-24). */
export function readableSave(version: number): boolean {
  return version >= 9 && version <= SAVE_VERSION
}

/** Cả ván, gồm phần chỉ máy chủ giữ (BR-07). Không bao giờ gửi cho trình duyệt. */
export type SaveData = {
  saveVersion: number
  gameId: string
  state: GameSnapshot
  /** Thứ tự ghế (thứ tự vào phòng): PostgreSQL `jsonb` không giữ thứ tự khoá của `state.players`. */
  seatOrder: string[]
  decks: Decks
  afterDebt: AfterDebt | null
  rollAgainAfterDecision: boolean
  /** Xong ô thì hỏi lên vòng sen (CN-41). */
  mayClimb?: boolean
  /** Phần góp cống đã chọn, còn giữ kín (CN-38). */
  offers?: Record<string, number>
  /** Ghế → tài khoản (CN-11, từ bản 2). */
  accounts: Record<string, string>
  /** Chỉ số kinh tế (CN-17, từ bản 6). */
  economy?: EconomyLog
}

/** Phần ván phòng giữ ngoài state công khai. */
export type ServerOnly = {
  decks: Decks
  afterDebt: AfterDebt | null
  rollAgainAfterDecision: boolean
  mayClimb: boolean
  offers: Map<string, number>
  accounts: Map<string, string>
}

export function encodeSave(input: { gameId: string; state: GameState } & ServerOnly): SaveData {
  return {
    saveVersion: SAVE_VERSION,
    gameId: input.gameId,
    state: structuredClone(input.state.toJSON() as GameSnapshot),
    seatOrder: [...input.state.players.keys()],
    decks: structuredClone(input.decks),
    afterDebt: input.afterDebt === null || input.afterDebt === 'finish' ? input.afterDebt : { ...input.afterDebt },
    rollAgainAfterDecision: input.rollAgainAfterDecision,
    mayClimb: input.mayClimb,
    offers: Object.fromEntries(input.offers),
    accounts: Object.fromEntries(input.accounts),
  }
}

export function decodeSave(data: SaveData): { state: GameState } & ServerOnly {
  return {
    state: stateFromSnapshot(data.state, data.seatOrder),
    decks: structuredClone(data.decks),
    afterDebt: data.afterDebt,
    rollAgainAfterDecision: data.rollAgainAfterDecision,
    mayClimb: data.mayClimb ?? false,
    offers: new Map(Object.entries(data.offers ?? {})),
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
  // Bản lưu trước giao thức 32 ghi `broken` thay cho `isle` (CN-41).
  const old = s as unknown as { broken?: boolean; isle?: string }
  target.isle = old.isle ?? (old.broken ? 'broken' : '')
  for (const [k, v] of Object.entries(s as unknown as Plain)) {
    // State luôn mang số giao thức của máy chủ đang chạy.
    if (k === 'players' || k === 'log' || k === 'loans' || k === 'protocolVersion' || k === 'broken') continue
    const cur = t[k]
    if (cur instanceof ArraySchema) fillArray(cur, v as unknown[])
    else if (cur instanceof MapSchema) fillMap(cur, v as Plain)
    else if (cur !== null && typeof cur === 'object') assignFlat(cur as Plain, v as Plain)
    else t[k] = v
  }
  // Mảng đối tượng phải dựng lại từng dòng.
  target.log.clear()
  for (const line of s.log) target.log.push(new LogState(line))
  // Bản lưu trước giao thức 24 chưa có sổ nợ.
  target.loans.clear()
  for (const l of s.loans ?? []) target.loans.push(new LoanState(l))
  target.players.clear()
  const ids = [...seatOrder.filter((id) => id in s.players), ...Object.keys(s.players).filter((id) => !seatOrder.includes(id))]
  for (const id of ids) {
    const p = s.players[id]!
    // Bản lưu trước giao thức 20 chưa có `picked`, trước 21 chưa có `idle`, trước 22 chưa có số liệu cả ván: nhân vật đã chơi cả ván thì coi như đã chọn.
    const { cards, ...rest } = p
    const player = new PlayerState({ ...NO_TALLY, ...rest, picked: rest.picked ?? true, idle: rest.idle ?? false, cards: new ArraySchema<string>(...cards) })
    target.players.set(id, player)
  }
}
