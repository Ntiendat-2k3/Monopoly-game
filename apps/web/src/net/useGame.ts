import { useCallback, useEffect, useState } from 'react'
import type { Room } from '@colyseus/sdk'
import {
  COMMAND_RESULT,
  JOIN_ERROR_CODES,
  ROOM_NAME,
  SEAT,
  SEAT_MOVED_CODE,
  SAID,
  type SaidMessage,
  type JoinError,
  type JoinOptions,
  type SeatMessage,
  type Command,
  type CommandBase,
  type CommandResult,
  type GameSnapshot,
  type SaleCommand,
  type TradeSideCommand, type LoanTermsCommand, type RentMercy,
} from '@benden/protocol'
import { loadSdk } from '../load'
import { getToken } from './auth'
import { SERVER_URL } from './server'

/** Token nối lại của phòng đang chơi, kèm mã phòng: `{ roomId, token }`. */
const TOKEN_KEY = 'benden.reconnectionToken'

/** Tạo phòng mới, hay vào phòng theo mã trong link mời (CN-11). */
export type GameTarget = { kind: 'create' } | { kind: 'join'; roomId: string }

function savedToken(roomId: string): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? 'null') as { roomId: string; token: string } | null
    return saved?.roomId === roomId ? saved.token : null
  } catch {
    return null
  }
}

function saveToken(room: Room) {
  sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ roomId: room.roomId, token: room.reconnectionToken }))
}

/** Lỗi vào phòng của Colyseus → mã của giao thức; lỗi khác (mất mạng) là null. */
function toJoinError(err: unknown): JoinError | null {
  const e = err as { code?: number; message?: string }
  const byCode = (Object.entries(JOIN_ERROR_CODES) as [JoinError, number][]).find(([, code]) => code === e.code)
  if (byCode) return byCode[0]
  // Colyseus tự khoá phòng khi đủ `maxClients` (4) và từ chối trước cả `onAuth`.
  if (/is locked/i.test(e.message ?? '')) return 'room-full'
  if (/not found/i.test(e.message ?? '')) return 'not-found'
  return null
}

export type ConnectionStatus = 'connecting' | 'online' | 'reconnecting' | 'offline'

type Listener = () => void

/**
 * Một kết nối dùng chung cho cả trang (StrictMode gọi effect hai lần,
 * không được vào phòng hai lần).
 */
class GameConnection {
  room: Room | null = null
  snapshot: GameSnapshot | null = null
  status: ConnectionStatus = 'connecting'
  lastResult: CommandResult | null = null
  /** Mã ghế máy chủ gửi qua tin `seat`; ván khôi phục thì khác mã phiên (CN-10). */
  seat: string | null = null
  /** Bị từ chối khi vào phòng (CN-11); null là chưa có lỗi. */
  joinError: JoinError | null = null
  /** Ghế đã sang kết nối khác của cùng tài khoản (CN-12). */
  moved = false
  /** Lệnh vừa gửi, chưa có trả lời: màn hình phản hồi ngay, kết quả vẫn chờ máy chủ (CN-17/AC-14). */
  pending: Command['type'] | null = null
  /** Câu trêu gần nhất của từng ghế (CN-28); `at` để biết là câu mới. */
  said: Record<string, { line: number; at: number }> = {}
  private listeners = new Set<Listener>()
  private started = false
  private name = ''

  start(target: GameTarget, name: string) {
    if (this.started) return
    this.started = true
    this.name = name
    void this.connect(target, name)
  }

  private async connect(target: GameTarget, name: string) {
    const sdk = await loadSdk().catch(() => null)
    if (!sdk) return this.set({ status: 'offline' })
    const client = new sdk.Client(SERVER_URL)
    let room: Room | null = null
    const token = target.kind === 'join' ? savedToken(target.roomId) : null
    if (token) {
      try {
        room = await client.reconnect(token)
      } catch {
        // Ghế hết giữ hoặc máy chủ đã khởi động lại: vào lại bằng tài khoản.
        sessionStorage.removeItem(TOKEN_KEY)
      }
    }
    if (!room) {
      const authToken = await getToken()
      if (authToken) client.auth.token = authToken
      const options: JoinOptions = { name }
      try {
        room =
          target.kind === 'create' ? await client.create(ROOM_NAME, options) : await client.joinById(target.roomId, options)
      } catch (err) {
        this.set({ status: 'offline', joinError: toJoinError(err) })
        return
      }
    }
    this.room = room
    saveToken(room)

    room.onMessage(SEAT, (m: SeatMessage) => this.set({ seat: m.seat }))
    room.onMessage(SAID, (m: SaidMessage) => this.set({ said: { ...this.said, [m.seat]: { line: m.line, at: Date.now() } } }))
    room.onStateChange((state) => this.set({ snapshot: (state as { toJSON(): GameSnapshot }).toJSON() }))
    room.onMessage(COMMAND_RESULT, (r: CommandResult) => this.set({ lastResult: r }))
    room.onDrop(() => this.set({ status: 'reconnecting' }))
    room.onReconnect(() => {
      saveToken(room)
      this.set({ status: 'online' })
    })
    room.onLeave((code) => {
      sessionStorage.removeItem(TOKEN_KEY)
      this.set({ status: 'offline', moved: code === SEAT_MOVED_CODE })
    })
    this.set({ status: 'online' })
  }

  /** Rời phòng hẳn (Đăng xuất): không giữ token nối lại. */
  async leave() {
    sessionStorage.removeItem(TOKEN_KEY)
    await this.room?.leave(true).catch(() => {})
  }

  /**
   * Sang phòng khác (CN-20/AC-20): vào được phòng mới rồi mới rời phòng đang ngồi, nên sai mã hay phòng đầy thì vẫn còn ghế cũ.
   * Vào được thì giữ sẵn token để trang mở lại đúng ghế mới; trả lỗi thì thôi.
   */
  async hop(roomId: string): Promise<JoinError | 'offline' | null> {
    let next: Room
    try {
      const sdk = await loadSdk()
      const client = new sdk.Client(SERVER_URL)
      const authToken = await getToken()
      if (authToken) client.auth.token = authToken
      next = await client.joinById(roomId, { name: this.name } satisfies JoinOptions)
    } catch (err) {
      return toJoinError(err) ?? 'offline'
    }
    await this.leave()
    saveToken(next)
    return null
  }

  /** Gửi một lệnh kèm trường riêng của nó (nếu có); máy chủ tự tính kết quả. */
  send<T extends Command['type']>(type: T, extra?: Omit<Extract<Command, { type: T }>, keyof CommandBase | 'type'>) {
    if (!this.room || !this.snapshot) return
    const command = {
      ...extra,
      type,
      gameId: this.room.roomId,
      commandId: crypto.randomUUID(),
      stateVersion: this.snapshot.stateVersion,
    } as Command
    this.room.send(type, command)
    this.set({ pending: type })
  }

  /** Câu trêu không phải lệnh của ván: không chờ trả lời, không khoá nút nào. */
  say(line: number) {
    this.room?.send('say', { type: 'say', line, gameId: this.room.roomId, commandId: crypto.randomUUID(), stateVersion: this.snapshot?.stateVersion ?? 0 } satisfies Command)
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private set(patch: Partial<Pick<GameConnection, 'snapshot' | 'status' | 'lastResult' | 'seat' | 'joinError' | 'moved' | 'pending' | 'said'>>) {
    // Có trả lời, ván đã đổi hay rớt mạng: hết chờ.
    if (patch.lastResult || patch.status || (patch.snapshot && patch.snapshot.stateVersion !== this.snapshot?.stateVersion)) this.pending = null
    Object.assign(this, patch)
    this.listeners.forEach((fn) => fn())
  }
}

const connection = new GameConnection()

export function useGame(target: GameTarget, name: string) {
  const [, force] = useState(0)
  useEffect(() => {
    const unsubscribe = connection.subscribe(() => force((n) => n + 1))
    connection.start(target, name)
    return () => {
      unsubscribe()
    }
  }, [target, name])

  const say = useCallback((line: number) => connection.say(line), [])
  const leave = useCallback(() => connection.leave(), [])
  const hop = useCallback((roomId: string) => connection.hop(roomId), [])
  const pickCharacter = useCallback((character: string) => connection.send('pickCharacter', { character }), [])
  const setReady = useCallback((ready: boolean) => connection.send('setReady', { ready }), [])
  const startGame = useCallback(() => connection.send('startGame'), [])
  const newGame = useCallback(() => connection.send('newGame'), [])
  const requestPause = useCallback(() => connection.send('requestPause'), [])
  const requestRemove = useCallback((seat: string) => connection.send('requestRemove', { seat }), [])
  const requestBot = useCallback((seat: string) => connection.send('requestBot', { seat }), [])
  const answerVote = useCallback((voteId: string, agree: boolean) => connection.send('answerVote', { voteId, agree }), [])
  const resume = useCallback(() => connection.send('resume'), [])
  const surrender = useCallback(() => connection.send('surrender'), [])
  const orderRoll = useCallback(() => connection.send('orderRoll'), [])
  const buy = useCallback((build: 0 | 1) => connection.send('buy', { build }), [])
  const decline = useCallback(() => connection.send('decline'), [])
  const roll = useCallback(() => connection.send('roll'), [])
  const endTurn = useCallback(() => connection.send('endTurn'), [])
  const build = useCallback((tile: number, levels: 1 | 2) => connection.send('build', { tile, levels }), [])
  const payJail = useCallback(() => connection.send('payJail'), [])
  const playCard = useCallback((cardId: string) => connection.send('useCard', { cardId }), [])
  const skipBuild = useCallback(() => connection.send('skipBuild'), [])
  const takeOver = useCallback(() => connection.send('takeOver'), [])
  const declineTakeOver = useCallback(() => connection.send('declineTakeOver'), [])
  const pickFestival = useCallback((tile: number) => connection.send('pickFestival', { tile }), [])
  const pickCard = useCallback((index: number) => connection.send('pickCard', { index }), [])
  const rideTo = useCallback((tile: number) => connection.send('rideTo', { tile }), [])
  const pointAt = useCallback((to: string) => connection.send('pointAt', { to }), [])
  const giveGift = useCallback((to: string, amount: number, line: number) => connection.send('giveGift', { to, amount, line }), [])
  const offerTribute = useCallback((amount: number) => connection.send('offerTribute', { amount }), [])
  const haunt = useCallback((tile: number) => connection.send('haunt', { tile }), [])
  const pickIsle = useCallback((isle: 'broken' | 'sky' | 'tet') => connection.send('pickIsle', { isle }), [])
  const pickTile = useCallback((tile: number) => connection.send('pickTile', { tile }), [])
  const steer = useCallback((steps: number) => connection.send('steer', { steps }), [])
  const climb = useCallback((up: boolean) => connection.send('climb', { up }), [])
  const goJail = useCallback(() => connection.send('goJail'), [])
  const refuseJail = useCallback(() => connection.send('refuseJail'), [])
  const payDebt = useCallback((sales: SaleCommand[]) => connection.send('payDebt', { sales }), [])
  const proposeTrade = useCallback(
    (offer: { to: string; give: TradeSideCommand; get: TradeSideCommand }) => connection.send('proposeTrade', offer),
    [],
  )
  const counterTrade = useCallback(
    (tradeId: string, offer: { give: TradeSideCommand; get: TradeSideCommand }) => connection.send('counterTrade', { tradeId, give: offer.give, get: offer.get }),
    [],
  )
  const acceptTrade = useCallback((tradeId: string, how?: RentMercy) => connection.send('acceptTrade', how ? { tradeId, how } : { tradeId }), [])
  const askLoan = useCallback((to: string, terms: LoanTermsCommand) => connection.send('askLoan', { to, ...terms }), [])
  const counterLoan = useCallback((tradeId: string, terms: LoanTermsCommand) => connection.send('counterLoan', { tradeId, ...terms }), [])
  const repayLoan = useCallback((loanId: string) => connection.send('repayLoan', { loanId }), [])
  const askExtend = useCallback((loanId: string) => connection.send('askExtend', { loanId }), [])
  const begRent = useCallback(() => connection.send('begRent'), [])
  const declineTrade = useCallback((tradeId: string) => connection.send('declineTrade', { tradeId }), [])
  const cancelTrade = useCallback((tradeId: string) => connection.send('cancelTrade', { tradeId }), [])
  return {
    status: connection.status,
    snapshot: connection.snapshot,
    sessionId: connection.seat ?? connection.room?.sessionId ?? null,
    lastResult: connection.lastResult,
    joinError: connection.joinError,
    moved: connection.moved,
    pending: connection.pending,
    said: connection.said,
    say,
    roomId: connection.room?.roomId ?? null,
    leave,
    hop,
    pickCharacter,
    setReady,
    startGame,
    newGame,
    requestPause,
    requestRemove,
    requestBot,
    answerVote,
    resume,
    surrender,
    orderRoll,
    roll,
    endTurn,
    buy,
    decline,
    build,
    payJail,
    playCard,
    skipBuild,
    takeOver,
    declineTakeOver,
    pickFestival,
    pickCard,
    goJail,
    refuseJail,
    payDebt,
    proposeTrade,
    counterTrade,
    askLoan,
    pointAt,
    rideTo,
    giveGift,
    offerTribute,
    haunt,
    pickIsle,
    pickTile,
    steer,
    climb,
    counterLoan,
    repayLoan,
    askExtend,
    begRent,
    acceptTrade,
    declineTrade,
    cancelTrade,
  }
}
