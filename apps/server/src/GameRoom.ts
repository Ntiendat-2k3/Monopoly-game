import { Room, type Client } from 'colyseus'
import { MapSchema, schema, t, type SchemaType } from '@colyseus/schema'
import { advance } from '@benden/rules'
import {
  COMMAND_RESULT,
  PROTOCOL_VERSION,
  type Command,
  type CommandResult,
} from '@benden/protocol'

/** Thời gian giữ ghế khi rớt mạng (mục 2 thiết kế: 90 giây). */
const RECONNECT_SECONDS = 90
/** Số mã lệnh đã xử lý được nhớ để trả lại kết quả cũ khi gửi lặp. */
const COMMAND_MEMORY = 500

export const PlayerState = schema(
  {
    name: t.string(),
    position: t.uint8(),
    credits: t.int32(),
    connected: t.boolean(),
  },
  'PlayerState',
)
export type PlayerState = SchemaType<typeof PlayerState>

export const GameState = schema(
  {
    protocolVersion: t.uint16(),
    stateVersion: t.uint32(),
    turn: t.string(),
    lastRoll: t.array('uint8'),
    players: t.map(PlayerState),
  },
  'GameState',
)
export type GameState = SchemaType<typeof GameState>

type RollCommand = Extract<Command, { type: 'roll' }>

function isRollCommand(x: unknown): x is RollCommand {
  const c = x as Partial<RollCommand> | null
  return (
    !!c &&
    c.type === 'roll' &&
    typeof c.commandId === 'string' &&
    c.commandId.length > 0 &&
    c.commandId.length <= 64 &&
    typeof c.stateVersion === 'number'
  )
}

/**
 * Phòng một ván. Hiện có tung xúc xắc và đi quân để thử đường mạng;
 * luật đầy đủ nằm trong @benden/rules (Mốc A), phòng chỉ gọi vào đó.
 */
export class GameRoom extends Room<{ state: GameState }> {
  maxClients = 4
  state = new GameState({
    protocolVersion: PROTOCOL_VERSION,
    stateVersion: 0,
    turn: '',
    players: new MapSchema<PlayerState>(),
  })

  /** Kết quả của các lệnh đã xử lý, theo mã lệnh (mục 3 thiết kế, bước 2). */
  private handled = new Map<string, CommandResult>()

  messages = {
    roll: (client: Client, payload: unknown) => {
      if (!isRollCommand(payload)) return this.reply(client, { commandId: '', ok: false, reason: 'bad-command' })
      const seen = this.handled.get(payload.commandId)
      if (seen) return this.reply(client, { ...seen, duplicate: true })

      const result = this.roll(client, payload)
      this.remember(result)
      this.reply(client, result)
    },
  }

  private roll(client: Client, cmd: RollCommand): CommandResult {
    const base = { commandId: cmd.commandId }
    if (client.sessionId !== this.state.turn) return { ...base, ok: false, reason: 'not-your-turn' }
    if (cmd.stateVersion !== this.state.stateVersion) return { ...base, ok: false, reason: 'stale-state' }
    const player = this.state.players.get(client.sessionId)
    if (!player) return { ...base, ok: false, reason: 'no-seat' }

    const a = 1 + Math.floor(Math.random() * 6)
    const b = 1 + Math.floor(Math.random() * 6)
    const moved = advance(player.position, a + b)
    player.position = moved.position
    if (moved.passedSalary) player.credits += 200
    this.state.lastRoll.clear()
    this.state.lastRoll.push(a, b)
    this.nextTurn()
    this.state.stateVersion++
    return { ...base, ok: true }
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
    this.state.players.set(
      client.sessionId,
      new PlayerState({
        name: options?.name?.slice(0, 24) || 'Ẩn danh',
        position: 0,
        credits: 1500,
        connected: true,
      }),
    )
    if (!this.state.turn) this.state.turn = client.sessionId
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
    // Thiết kế: không tự phá sản khi đóng tab. Tạm thời chỉ đánh dấu mất kết nối.
    const player = this.state.players.get(client.sessionId)
    if (player) player.connected = false
  }

  private nextTurn() {
    const ids = [...this.state.players.keys()]
    const i = ids.indexOf(this.state.turn)
    this.state.turn = ids[(i + 1) % ids.length] ?? ''
  }
}
