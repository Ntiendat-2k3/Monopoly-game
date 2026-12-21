import { useCallback, useEffect, useState } from 'react'
import { Client, type Room } from '@colyseus/sdk'
import {
  COMMAND_RESULT,
  ROOM_NAME,
  SEAT,
  type SeatMessage,
  type Command,
  type CommandBase,
  type CommandResult,
  type GameSnapshot,
  type TradeSideCommand,
} from '@benden/protocol'

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? `http://${location.hostname}:2567`
const TOKEN_KEY = 'benden.reconnectionToken'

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
  private listeners = new Set<Listener>()
  private started = false

  start(name: string) {
    if (this.started) return
    this.started = true
    void this.connect(name)
  }

  private async connect(name: string) {
    const client = new Client(SERVER_URL)
    const token = sessionStorage.getItem(TOKEN_KEY)
    let room: Room | null = null
    if (token) {
      try {
        room = await client.reconnect(token)
      } catch {
        // Ghế hết giữ hoặc máy chủ đã khởi động lại: vào lại theo tên.
        sessionStorage.removeItem(TOKEN_KEY)
      }
    }
    if (!room) {
      try {
        room = await client.joinOrCreate(ROOM_NAME, { name })
      } catch (err) {
        // Phòng khôi phục từ chối tên không có ghế hay ghế đã có người: mở phòng mới (CN-10).
        const reason = err instanceof Error ? err.message : ''
        if (reason === 'no-seat' || reason === 'seat-taken') {
          room = await client.create(ROOM_NAME, { name }).catch(() => null)
        }
      }
    }
    if (!room) {
      this.set({ status: 'offline' })
      return
    }
    this.room = room
    sessionStorage.setItem(TOKEN_KEY, room.reconnectionToken)

    room.onMessage(SEAT, (m: SeatMessage) => this.set({ seat: m.seat }))
    room.onStateChange((state) => this.set({ snapshot: (state as { toJSON(): GameSnapshot }).toJSON() }))
    room.onMessage(COMMAND_RESULT, (r: CommandResult) => this.set({ lastResult: r }))
    room.onDrop(() => this.set({ status: 'reconnecting' }))
    room.onReconnect(() => {
      sessionStorage.setItem(TOKEN_KEY, room.reconnectionToken)
      this.set({ status: 'online' })
    })
    room.onLeave(() => {
      sessionStorage.removeItem(TOKEN_KEY)
      this.set({ status: 'offline' })
    })
    this.set({ status: 'online' })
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
  }

  /** Mã phiên đấu giá đang chạy; rỗng là không có. */
  get auctionId() {
    return this.snapshot?.auction.id ?? ''
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private set(patch: Partial<Pick<GameConnection, 'snapshot' | 'status' | 'lastResult' | 'seat'>>) {
    Object.assign(this, patch)
    this.listeners.forEach((fn) => fn())
  }
}

const connection = new GameConnection()

export function useGame(name: string) {
  const [, force] = useState(0)
  useEffect(() => {
    const unsubscribe = connection.subscribe(() => force((n) => n + 1))
    connection.start(name)
    return () => {
      unsubscribe()
    }
  }, [name])

  const orderRoll = useCallback(() => connection.send('orderRoll'), [])
  const buy = useCallback(() => connection.send('buy'), [])
  const decline = useCallback(() => connection.send('decline'), [])
  const bid = useCallback((amount: number) => connection.send('bid', { auctionId: connection.auctionId, amount }), [])
  const passBid = useCallback(() => connection.send('passBid', { auctionId: connection.auctionId }), [])
  const roll = useCallback(() => connection.send('roll'), [])
  const endTurn = useCallback(() => connection.send('endTurn'), [])
  const build = useCallback((tile: number) => connection.send('build', { tile }), [])
  const payJail = useCallback(() => connection.send('payJail'), [])
  const playCard = useCallback((cardId: string) => connection.send('useCard', { cardId }), [])
  const mortgage = useCallback((tile: number) => connection.send('mortgage', { tile }), [])
  const unmortgage = useCallback((tile: number) => connection.send('unmortgage', { tile }), [])
  const sellBuilding = useCallback((tile: number) => connection.send('sellBuilding', { tile }), [])
  const proposeTrade = useCallback(
    (offer: { to: string; give: TradeSideCommand; get: TradeSideCommand }) => connection.send('proposeTrade', offer),
    [],
  )
  const acceptTrade = useCallback((tradeId: string) => connection.send('acceptTrade', { tradeId }), [])
  const declineTrade = useCallback((tradeId: string) => connection.send('declineTrade', { tradeId }), [])
  const cancelTrade = useCallback((tradeId: string) => connection.send('cancelTrade', { tradeId }), [])
  return {
    status: connection.status,
    snapshot: connection.snapshot,
    sessionId: connection.seat ?? connection.room?.sessionId ?? null,
    lastResult: connection.lastResult,
    orderRoll,
    roll,
    endTurn,
    buy,
    decline,
    bid,
    passBid,
    build,
    payJail,
    playCard,
    mortgage,
    unmortgage,
    sellBuilding,
    proposeTrade,
    acceptTrade,
    declineTrade,
    cancelTrade,
  }
}
