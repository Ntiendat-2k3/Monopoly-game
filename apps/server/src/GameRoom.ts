import { Room, type Client } from 'colyseus'
import { ArraySchema, MapSchema, schema, t, type SchemaType } from '@colyseus/schema'
import { START_CREDITS, resolveOrder, takeRoll, turnOrder, type Dice } from '@benden/rules'
import {
  COMMAND_RESULT,
  PROTOCOL_VERSION,
  type Command,
  type CommandResult,
  type GamePhase,
  type TurnStep,
} from '@benden/protocol'

/** Thời gian giữ ghế khi rớt mạng (mục 2 thiết kế: 90 giây). */
const RECONNECT_SECONDS = 90
/** Số mã lệnh đã xử lý được nhớ để trả lại kết quả cũ khi gửi lặp. */
const COMMAND_MEMORY = 500
/** Số người tối thiểu để chọn thứ tự và bắt đầu ván. */
const MIN_PLAYERS = 2

export const PlayerState = schema(
  {
    name: t.string(),
    position: t.uint8(),
    credits: t.int32(),
    connected: t.boolean(),
    orderRoll: t.uint8(),
    mustReroll: t.boolean(),
    doubles: t.uint8(),
    signalLost: t.boolean(),
  },
  'PlayerState',
)
export type PlayerState = SchemaType<typeof PlayerState>

export const GameState = schema(
  {
    protocolVersion: t.uint16(),
    stateVersion: t.uint32(),
    phase: t.string(),
    turn: t.string(),
    turnStep: t.string(),
    order: t.array('string'),
    lastRoll: t.array('uint8'),
    players: t.map(PlayerState),
  },
  'GameState',
)
export type GameState = SchemaType<typeof GameState>

/** Lệnh CN-02 xử lý; chỉ mang các trường của CommandBase. */
type TurnCommandType = 'orderRoll' | 'roll' | 'endTurn'
type TurnCommand = Extract<Command, { type: TurnCommandType }>

function isCommand(x: unknown, type: TurnCommandType): x is TurnCommand {
  const c = x as Partial<TurnCommand> | null
  return (
    !!c &&
    c.type === type &&
    typeof c.commandId === 'string' &&
    c.commandId.length > 0 &&
    c.commandId.length <= 64 &&
    typeof c.stateVersion === 'number'
  )
}

function rollDie(): number {
  return 1 + Math.floor(Math.random() * 6)
}

/**
 * Phòng một ván: chọn người đi trước rồi chơi theo lượt (CN-02).
 * Luật nằm trong @benden/rules; phòng tạo xúc xắc, gọi luật và giữ state.
 */
export class GameRoom extends Room<{ state: GameState }> {
  maxClients = 4
  state = new GameState({
    protocolVersion: PROTOCOL_VERSION,
    stateVersion: 0,
    phase: 'order' satisfies GamePhase,
    turn: '',
    turnStep: 'roll' satisfies TurnStep,
    order: new ArraySchema<string>(),
    players: new MapSchema<PlayerState>(),
  })

  /** Kết quả của các lệnh đã xử lý, theo mã lệnh (BR-02). */
  private handled = new Map<string, CommandResult>()

  messages = {
    orderRoll: (client: Client, payload: unknown) => this.handle(client, payload, 'orderRoll', () => this.orderRoll(client)),
    roll: (client: Client, payload: unknown) => this.handle(client, payload, 'roll', (cmd) => this.roll(client, cmd)),
    endTurn: (client: Client, payload: unknown) => this.handle(client, payload, 'endTurn', (cmd) => this.endTurn(client, cmd)),
  }

  /** Kiểm hình dạng lệnh, chống trùng commandId, rồi chạy lệnh và trả kết quả. */
  private handle(
    client: Client,
    payload: unknown,
    type: TurnCommandType,
    run: (cmd: TurnCommand) => Omit<CommandResult, 'commandId'>,
  ) {
    if (!isCommand(payload, type)) return this.reply(client, { commandId: '', ok: false, reason: 'bad-command' })
    const seen = this.handled.get(payload.commandId)
    if (seen) return this.reply(client, { ...seen, duplicate: true })

    const result = { commandId: payload.commandId, ...run(payload) }
    this.remember(result)
    this.reply(client, result)
  }

  /** Những người đang phải tung chọn thứ tự: nhóm bằng tổng nếu có, không thì mọi ghế. */
  private contenders(): string[] {
    const ids = [...this.state.players.keys()]
    const tied = ids.filter((id) => this.state.players.get(id)?.mustReroll)
    return tied.length > 0 ? tied : ids
  }

  private orderRoll(client: Client): Omit<CommandResult, 'commandId'> {
    if (this.state.phase !== 'order') return { ok: false, reason: 'wrong-phase' }
    const player = this.state.players.get(client.sessionId)
    if (!player) return { ok: false, reason: 'no-seat' }
    if (this.state.players.size < MIN_PLAYERS) return { ok: false, reason: 'not-enough-players' }
    if (player.orderRoll > 0 || !this.contenders().includes(client.sessionId)) {
      return { ok: false, reason: 'already-rolled' }
    }

    const dice: Dice = [rollDie(), rollDie()]
    player.orderRoll = dice[0] + dice[1]
    this.setLastRoll(dice)
    this.settleOrder()
    this.state.stateVersion++
    return { ok: true }
  }

  /** Mọi người cần tung đã có kết quả thì chốt người đi trước, hoặc cho nhóm bằng tổng tung lại. */
  private settleOrder() {
    if (this.state.phase !== 'order' || this.state.players.size < MIN_PLAYERS) return
    const group = this.contenders()
    const totals: Record<string, number> = {}
    for (const id of group) {
      const p = this.state.players.get(id)
      if (!p || p.orderRoll === 0) return
      totals[id] = p.orderRoll
    }

    const outcome = resolveOrder(totals)
    if ('reroll' in outcome) {
      this.state.players.forEach((p, id) => {
        p.mustReroll = outcome.reroll.includes(id)
        if (p.mustReroll) p.orderRoll = 0
      })
      return
    }

    const seats = [...this.state.players.keys()]
    this.state.players.forEach((p) => (p.mustReroll = false))
    this.state.order.clear()
    this.state.order.push(...turnOrder(seats, outcome.first))
    this.state.turn = outcome.first
    this.state.turnStep = 'roll' satisfies TurnStep
    this.state.phase = 'playing' satisfies GamePhase
    // Ván đã bắt đầu: người mới vào sẽ sang phòng khác (CN-20 thay bằng phòng chờ).
    void this.lock()
  }

  private roll(client: Client, cmd: TurnCommand): Omit<CommandResult, 'commandId'> {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    if (client.sessionId !== this.state.turn) return { ok: false, reason: 'not-your-turn' }
    if (cmd.stateVersion !== this.state.stateVersion) return { ok: false, reason: 'stale-state' }
    if (this.state.turnStep !== 'roll') return { ok: false, reason: 'must-end-turn' }
    const player = this.state.players.get(client.sessionId)
    if (!player) return { ok: false, reason: 'no-seat' }

    // Tạm tới CN-06: người Mất tín hiệu tung như thường và trạng thái được xoá.
    player.signalLost = false
    const dice: Dice = [rollDie(), rollDie()]
    const r = takeRoll(player, dice)
    player.position = r.position
    player.credits = r.credits
    player.doubles = r.doubles
    player.signalLost = r.signalLost
    this.setLastRoll(dice)
    this.state.turnStep = (r.rollAgain ? 'roll' : 'end') satisfies TurnStep
    this.state.stateVersion++
    return { ok: true }
  }

  private endTurn(client: Client, cmd: TurnCommand): Omit<CommandResult, 'commandId'> {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    if (client.sessionId !== this.state.turn) return { ok: false, reason: 'not-your-turn' }
    if (cmd.stateVersion !== this.state.stateVersion) return { ok: false, reason: 'stale-state' }
    if (this.state.turnStep !== 'end') return { ok: false, reason: 'must-roll' }

    const player = this.state.players.get(client.sessionId)
    if (player) player.doubles = 0
    const order = [...this.state.order]
    const i = order.indexOf(this.state.turn)
    this.state.turn = order[(i + 1) % order.length] ?? ''
    this.state.turnStep = 'roll' satisfies TurnStep
    this.state.stateVersion++
    return { ok: true }
  }

  private setLastRoll(dice: Dice) {
    this.state.lastRoll.clear()
    this.state.lastRoll.push(dice[0], dice[1])
  }

  private remember(result: CommandResult) {
    this.handled.set(result.commandId, result)
    if (this.handled.size > COMMAND_MEMORY) {
      const oldest = this.handled.keys().next().value
      if (oldest !== undefined) this.handled.delete(oldest)
    }
  }

  private reply(client: Client, result: CommandResult) {
    client.send(COMMAND_RESULT, result)
  }

  onJoin(client: Client, options?: { name?: string }) {
    // Vào lúc nhóm bằng tổng đang tung lại thì cũng tung cùng nhóm đó.
    const tieRunning = [...this.state.players.values()].some((p) => p.mustReroll)
    this.state.players.set(
      client.sessionId,
      new PlayerState({
        name: options?.name?.slice(0, 24) || 'Ẩn danh',
        position: 0,
        credits: START_CREDITS,
        connected: true,
        orderRoll: 0,
        mustReroll: tieRunning,
        doubles: 0,
        signalLost: false,
      }),
    )
    this.state.stateVersion++
  }

  onDrop(client: Client) {
    const player = this.state.players.get(client.sessionId)
    if (player) player.connected = false
    this.allowReconnection(client, RECONNECT_SECONDS)
  }

  onReconnect(client: Client) {
    const player = this.state.players.get(client.sessionId)
    if (player) player.connected = true
  }

  onLeave(client: Client) {
    if (this.state.phase === 'order') {
      // Đang chọn thứ tự: bỏ ghế để ván không treo, rồi kiểm lại điều kiện chốt.
      this.state.players.delete(client.sessionId)
      this.settleOrder()
      this.state.stateVersion++
      return
    }
    // Đang chơi: không tự phá sản khi đóng tab. Tạm thời chỉ đánh dấu mất kết nối.
    const player = this.state.players.get(client.sessionId)
    if (player) player.connected = false
  }
}
