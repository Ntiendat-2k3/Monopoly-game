import { Room, type Client, type Delayed } from 'colyseus'
import { ArraySchema, MapSchema, schema, t, type SchemaType } from '@colyseus/schema'
import {
  AUCTION_SECONDS,
  BANK_HOTELS,
  BANK_HOUSES,
  MIN_BID,
  START_CREDITS,
  auctionPriority,
  checkBuild,
  payRent,
  priceOf,
  purchase,
  rentOf,
  resolveAuction,
  resolveOrder,
  takeRoll,
  turnOrder,
  type Bids,
  type Dice,
} from '@benden/rules'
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

/** Đấu giá đang chạy; `id` rỗng là không có. Giá kín không nằm ở đây (BR-07). */
export const AuctionState = schema(
  {
    id: t.string(),
    tile: t.uint8(),
    round: t.uint8(),
    deadline: t.float64(),
    bidders: t.array('string'),
    submitted: t.array('string'),
    priority: t.array('string'),
  },
  'AuctionState',
)
export type AuctionState = SchemaType<typeof AuctionState>

/** Kết quả đấu giá gần nhất; `tile` -1 là chưa có, `winner` rỗng là không ai trả giá. */
export const AuctionResultState = schema(
  {
    tile: t.int16(),
    winner: t.string(),
    price: t.uint32(),
    bids: t.map('uint32'),
  },
  'AuctionResultState',
)
export type AuctionResultState = SchemaType<typeof AuctionResultState>

/** Lần thu thuê gần nhất (CN-04); `tile` -1 là chưa có. */
export const RentState = schema(
  {
    tile: t.int16(),
    payer: t.string(),
    owner: t.string(),
    rent: t.uint32(),
    paid: t.uint32(),
    doubled: t.boolean(),
    ferries: t.uint8(),
    level: t.uint8(),
  },
  'RentState',
)
export type RentState = SchemaType<typeof RentState>

/** Kho chung còn lại (CN-05). */
export const BankState = schema({ houses: t.uint8(), hotels: t.uint8() }, 'BankState')
export type BankState = SchemaType<typeof BankState>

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
    owners: t.map('string'),
    auction: t.ref(AuctionState),
    lastAuction: t.ref(AuctionResultState),
    lastRent: t.ref(RentState),
    /** Mã ô → cấp 1–5; thiếu khoá là cấp 0 (CN-05). */
    levels: t.map('uint8'),
    bank: t.ref(BankState),
  },
  'GameState',
)
export type GameState = SchemaType<typeof GameState>

/** Lệnh chỉ mang các trường của CommandBase. */
type BaseCommandType = 'orderRoll' | 'roll' | 'endTurn' | 'buy' | 'decline'
type BaseCommand = Extract<Command, { type: BaseCommandType }>
type BidCommand = Extract<Command, { type: 'bid' }>
type PassBidCommand = Extract<Command, { type: 'passBid' }>
type BuildCommand = Extract<Command, { type: 'build' }>
type Result = Omit<CommandResult, 'commandId'>

function hasBase(x: unknown, type: Command['type']): x is Command {
  const c = x as Partial<Command> | null
  return (
    !!c &&
    c.type === type &&
    typeof c.commandId === 'string' &&
    c.commandId.length > 0 &&
    c.commandId.length <= 64 &&
    typeof c.stateVersion === 'number'
  )
}

function isBid(x: unknown): x is BidCommand {
  const c = x as Partial<BidCommand>
  return hasBase(x, 'bid') && typeof c.auctionId === 'string' && Number.isInteger(c.amount)
}

function isPassBid(x: unknown): x is PassBidCommand {
  return hasBase(x, 'passBid') && typeof (x as Partial<PassBidCommand>).auctionId === 'string'
}

function isBuild(x: unknown): x is BuildCommand {
  const tile = (x as Partial<BuildCommand>).tile
  return hasBase(x, 'build') && Number.isInteger(tile) && (tile as number) >= 0 && (tile as number) < 24
}

function rollDie(): number {
  return 1 + Math.floor(Math.random() * 6)
}

/**
 * Phòng một ván: chọn người đi trước, chơi theo lượt (CN-02), mua lô và đấu giá kín (CN-03).
 * Luật nằm trong @benden/rules; phòng tạo xúc xắc, giữ giá kín, hẹn giờ và giữ state.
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
    owners: new MapSchema<string>(),
    auction: new AuctionState({ id: '', tile: 0, round: 0, deadline: 0 }),
    lastAuction: new AuctionResultState({ tile: -1, winner: '', price: 0 }),
    lastRent: new RentState({ tile: -1, payer: '', owner: '', rent: 0, paid: 0, doubled: false, ferries: 0, level: 0 }),
    levels: new MapSchema<number>(),
    bank: new BankState({ houses: BANK_HOUSES, hotels: BANK_HOTELS }),
  })

  /** Kết quả của các lệnh đã xử lý, theo mã lệnh (BR-02). */
  private handled = new Map<string, CommandResult>()
  /** Đứng lô xong (mua, từ chối, đấu giá) thì tung tiếp hay chờ Kết thúc lượt. */
  private rollAgainAfterDecision = false
  /** Giá kín của vòng đấu giá đang chạy; chỉ ở máy chủ (BR-07). 0 là bỏ qua. */
  private bids = new Map<string, number>()
  private auctionTimer: Delayed | undefined

  messages = {
    orderRoll: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'orderRoll'), () => this.orderRoll(client)),
    roll: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'roll'), (cmd) => this.roll(client, cmd)),
    endTurn: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'endTurn'), (cmd) => this.endTurn(client, cmd)),
    buy: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'buy'), (cmd) => this.buy(client, cmd)),
    decline: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'decline'), (cmd) => this.decline(client, cmd)),
    bid: (client: Client, payload: unknown) =>
      this.handle(client, payload, isBid(payload), (cmd) => this.submitBid(client, cmd as BidCommand)),
    passBid: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPassBid(payload), (cmd) => this.submitBid(client, cmd as PassBidCommand)),
    build: (client: Client, payload: unknown) =>
      this.handle(client, payload, isBuild(payload), (cmd) => this.build(client, cmd as BuildCommand)),
  }

  /** Kiểm hình dạng lệnh, chống trùng commandId, rồi chạy lệnh và trả kết quả. */
  private handle(client: Client, payload: unknown, valid: boolean, run: (cmd: Command) => Result) {
    if (!valid) {
      // Trả lại đúng mã lệnh nếu có, để người gửi ghép được kết quả với lệnh của mình.
      const raw = (payload as { commandId?: unknown } | null)?.commandId
      const commandId = typeof raw === 'string' && raw.length <= 64 ? raw : ''
      return this.reply(client, { commandId, ok: false, reason: 'bad-command' })
    }
    const cmd = payload as Command
    const seen = this.handled.get(cmd.commandId)
    if (seen) return this.reply(client, { ...seen, duplicate: true })

    const result = { commandId: cmd.commandId, ...run(cmd) }
    this.remember(result)
    this.reply(client, result)
  }

  // ---------- Chọn người đi trước (CN-02) ----------

  /** Những người đang phải tung chọn thứ tự: nhóm bằng tổng nếu có, không thì mọi ghế. */
  private contenders(): string[] {
    const ids = [...this.state.players.keys()]
    const tied = ids.filter((id) => this.state.players.get(id)?.mustReroll)
    return tied.length > 0 ? tied : ids
  }

  private orderRoll(client: Client): Result {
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

  // ---------- Lượt (CN-02) ----------

  /** Kiểm chung cho lệnh của người tới lượt: đúng giai đoạn, đúng người, đúng phiên bản. */
  private checkTurn(client: Client, cmd: Command): Result | null {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    if (client.sessionId !== this.state.turn) return { ok: false, reason: 'not-your-turn' }
    if (cmd.stateVersion !== this.state.stateVersion) return { ok: false, reason: 'stale-state' }
    return null
  }

  /** Bước `buy` / `auction` chặn tung và Kết thúc lượt (AC-14 của CN-03). */
  private pendingDecision(): Result | null {
    if (this.state.turnStep === 'buy') return { ok: false, reason: 'must-decide' }
    if (this.state.turnStep === 'auction') return { ok: false, reason: 'auction-running' }
    return null
  }

  private roll(client: Client, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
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

    this.rollAgainAfterDecision = r.rollAgain
    // Lương đã cộng trong takeRoll, nên trả thuê sau lương. Lần đôi thứ ba vào ô 09: không xét gì.
    const owner = this.state.owners.get(String(r.position))
    const forSale = !r.signalLost && priceOf(r.position) !== null && owner === undefined
    if (forSale) this.state.turnStep = 'buy' satisfies TurnStep
    else {
      if (!r.signalLost && owner !== undefined && owner !== client.sessionId) this.collectRent(client.sessionId, r.position)
      this.finishLanding()
    }
    this.state.stateVersion++
    return { ok: true }
  }

  /** Máy chủ tự thu thuê: trừ người đứng (thiếu thì trả hết số đang có), cộng chủ (BR-CN04-04, -05). */
  private collectRent(payerId: string, tile: number) {
    const due = rentOf(tile, Object.fromEntries(this.state.owners.entries()), Object.fromEntries(this.state.levels.entries()))
    const payer = this.state.players.get(payerId)
    if (!due || !payer) return
    const owner = this.state.players.get(due.owner)
    const { credits, paid } = payRent(payer.credits, due.rent)
    payer.credits = credits
    if (owner) owner.credits += paid
    const last = this.state.lastRent
    last.tile = tile
    last.payer = payerId
    last.owner = due.owner
    last.rent = due.rent
    last.paid = paid
    last.doubled = due.doubled
    last.ferries = due.ferries
    last.level = due.level
  }

  /** Xong việc ở ô vừa đứng: ra đôi thì tung tiếp, không thì chờ Kết thúc lượt. */
  private finishLanding() {
    this.state.turnStep = (this.rollAgainAfterDecision ? 'roll' : 'end') satisfies TurnStep
    this.rollAgainAfterDecision = false
  }

  private endTurn(client: Client, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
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

  // ---------- Xây nhà và khách sạn (CN-05) ----------

  /** Xây một cấp ở lô của mình, khi chưa tung hoặc đã tung xong; không đổi `turnStep` (BR-CN05-04). */
  private build(client: Client, cmd: BuildCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    const player = this.state.players.get(client.sessionId)
    if (!player) return { ok: false, reason: 'no-seat' }

    const bank = this.state.bank
    const r = checkBuild(
      cmd.tile,
      client.sessionId,
      player.credits,
      Object.fromEntries(this.state.owners.entries()),
      Object.fromEntries(this.state.levels.entries()),
      { houses: bank.houses, hotels: bank.hotels },
    )
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits -= r.cost
    this.state.levels.set(String(cmd.tile), r.level)
    bank.houses = r.bank.houses
    bank.hotels = r.bank.hotels
    this.state.stateVersion++
    return { ok: true }
  }

  // ---------- Mua lô (CN-03) ----------

  private buy(client: Client, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd)
    if (denied) return denied
    if (this.state.turnStep !== 'buy') return { ok: false, reason: 'no-offer' }
    const player = this.state.players.get(client.sessionId)
    if (!player) return { ok: false, reason: 'no-seat' }

    const r = purchase(player.credits, player.position)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits = r.credits
    this.state.owners.set(String(player.position), client.sessionId)
    this.finishLanding()
    this.state.stateVersion++
    return { ok: true }
  }

  private decline(client: Client, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd)
    if (denied) return denied
    if (this.state.turnStep !== 'buy') return { ok: false, reason: 'no-offer' }
    const player = this.state.players.get(client.sessionId)
    if (!player) return { ok: false, reason: 'no-seat' }

    // Mọi ghế trong ván được đấu, kể cả người vừa từ chối (BR-CN03-04).
    const order = [...this.state.order]
    this.openAuction(player.position, order, 1, auctionPriority(order, this.state.turn))
    this.state.stateVersion++
    return { ok: true }
  }

  // ---------- Đấu giá kín (CN-03) ----------

  private openAuction(tile: number, bidders: readonly string[], round: 1 | 2, priority: readonly string[]) {
    this.auctionTimer?.clear()
    this.bids.clear()
    const a = this.state.auction
    a.id = crypto.randomUUID()
    a.tile = tile
    a.round = round
    a.deadline = Date.now() + AUCTION_SECONDS * 1000
    a.bidders.clear()
    a.bidders.push(...bidders)
    a.submitted.clear()
    a.priority.clear()
    a.priority.push(...priority)
    this.state.turnStep = 'auction' satisfies TurnStep
    const id = a.id
    this.auctionTimer = this.clock.setTimeout(() => this.closeAuction(id), AUCTION_SECONDS * 1000)
  }

  /** Bỏ giá kín (`bid`) hoặc bỏ qua (`passBid`). Không kiểm stateVersion, kiểm mã phiên đấu. */
  private submitBid(client: Client, cmd: BidCommand | PassBidCommand): Result {
    const a = this.state.auction
    if (!a.id || cmd.auctionId !== a.id) return { ok: false, reason: 'no-auction' }
    if (!a.bidders.includes(client.sessionId)) return { ok: false, reason: 'not-in-auction' }
    if (this.bids.has(client.sessionId)) return { ok: false, reason: 'already-bid' }

    let amount = 0
    if (cmd.type === 'bid') {
      const player = this.state.players.get(client.sessionId)
      if (!player) return { ok: false, reason: 'no-seat' }
      if (cmd.amount < MIN_BID) return { ok: false, reason: 'bid-too-low' }
      if (cmd.amount > player.credits) return { ok: false, reason: 'not-enough-credits' }
      amount = cmd.amount
    }
    this.bids.set(client.sessionId, amount)
    a.submitted.push(client.sessionId)
    if (a.bidders.every((id) => this.bids.has(id))) this.closeAuction(a.id)
    this.state.stateVersion++
    return { ok: true }
  }

  /** Chốt vòng đấu giá đúng một lần: hết giờ hoặc khi mọi người đã gửi. */
  private closeAuction(id: string) {
    const a = this.state.auction
    if (!a.id || a.id !== id) return
    this.auctionTimer?.clear()
    this.auctionTimer = undefined

    const bids: Bids = {}
    for (const bidder of a.bidders) bids[bidder] = this.bids.get(bidder) ?? 0
    const tile = a.tile
    const outcome = resolveAuction(bids, a.round === 2 ? 2 : 1, [...a.priority])

    if ('rebid' in outcome) {
      this.openAuction(tile, outcome.rebid, 2, [...a.priority])
      this.state.stateVersion++
      return
    }

    const result = this.state.lastAuction
    result.tile = tile
    result.winner = ''
    result.price = 0
    result.bids.clear()
    for (const [bidder, amount] of Object.entries(bids)) result.bids.set(bidder, amount)

    if ('winner' in outcome) {
      const winner = this.state.players.get(outcome.winner)
      // Trong lúc đấu giá không ai đổi được CR; vẫn kiểm lại cho chắc (BR-03).
      if (winner && winner.credits >= outcome.price) {
        winner.credits -= outcome.price
        this.state.owners.set(String(tile), outcome.winner)
        result.winner = outcome.winner
        result.price = outcome.price
      }
    }

    a.id = ''
    a.bidders.clear()
    a.submitted.clear()
    this.bids.clear()
    this.finishLanding()
    this.state.stateVersion++
  }

  // ---------- Chung ----------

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
    // Đang đấu giá thì người này hết giờ sẽ tính là bỏ qua (BR-CN03-04).
    const player = this.state.players.get(client.sessionId)
    if (player) player.connected = false
  }
}
