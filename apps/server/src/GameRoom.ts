import { Room, ServerError, type AuthContext, type Client, type Delayed, type Deferred, matchMaker } from 'colyseus'
import { AuthError, createVerifier, type Verifier } from './auth'
import { decideJoin, type JoinDecision } from './seats'
import { ArraySchema, MapSchema } from '@colyseus/schema'
import { newPlayer, resetToLobby } from './lobby'
import { newGameState, type PlayerState, type AfterDebt, type GameState } from './state'
import { trackEconomy, type EconomyLog } from './economy'
import { applySnapshot, encodeSave, savedRound, type SaveData } from './save'
import { addLog } from './log'
import { newRoomCode } from './roomCode'
import { MemoryStore, type GameStore } from './store'
import {
  AUCTION_SECONDS,
  MIN_BID,
  MIN_PLAYERS,
  canStart,
  canRemove,
  canUseBot,
  botMove,
  type BotMove,
  pauseAfter,
  voteResult,
  type PauseReason,
  checkPick,
  firstFree,
  auctionPriority,
  checkBuild,
  payToLeave,
  rollWhileLost,
  cardEffect,
  cardKind,
  draw,
  EVENT_TILES,
  INFRA_FEE,
  INFRA_TILE,
  newDeck,
  returnCard,
  usePass,
  bankrupt,
  checkMortgage,
  checkSell,
  checkUnmortgage,
  liquidationValue,
  settleCharge,
  winnerOf,
  applyTrade,
  checkTrade,
  TRADE_TIMEOUT_MS,
  type TradeOffer,
  type Holdings,
  type Deck,
  SIGNAL_FEE,
  SALARY,
  priceOf,
  purchase,
  rentOf,
  resolveAuction,
  resolveOrder,
  takeRoll,
  rentFactor,
  startCredits,
  startsNewRound,
  turnOrder,
  type Bids,
  type Dice,
} from '@benden/rules'
import {
  COMMAND_RESULT,
  SEAT,
  JOIN_ERROR_CODES,
  SEAT_MOVED_CODE,
  type JoinOptions,
  type SeatMessage,
  type Command,
  type CommandResult,
  type GamePhase,
  type LogReason,
  type TurnStep,
} from '@benden/protocol'

/** Thời gian giữ ghế khi rớt mạng (mục 2 thiết kế: 90 giây). */
const RECONNECT_SECONDS = 90
/** Số mã lệnh đã xử lý được nhớ để trả lại kết quả cũ khi gửi lặp. */
const COMMAND_MEMORY = 500
/** Đồng hồ đấu giá, giao dịch chạy lại sau khi tạm dừng còn ít nhất chừng này (CN-12, AC-10). */
const MIN_RESUME_MS = 5000
/** Ghi lỗi thì ván quay về bản cũ; chừng này sau xét lại ai đang vắng (CN-12). */
const RECONCILE_MS = 5000
/** Bot làm mỗi việc cách nhau chừng này, để mọi người kịp xem (CN-13). */
const BOT_MS = 2000
/** Vừa tung thì bot chờ thêm cho các máy xóc xong và quân đi tới nơi (CN-19/AC-06). */
const BOT_AFTER_ROLL_MS = 4500
/** Lệnh vẫn nhận khi ván tạm dừng (BR-CN12-03). */
const PAUSE_COMMANDS: ReadonlySet<Command['type']> = new Set(['requestPause', 'requestRemove', 'requestBot', 'answerVote', 'resume', 'surrender'])

/** Lệnh chỉ mang các trường của CommandBase. */
/** Lệnh nhắm vào một ghế vắng: cho rời ván (CN-12), cho bot đánh thay (CN-13). */
type SeatCommand = Extract<Command, { type: 'requestRemove' | 'requestBot' }>
type AnswerVoteCommand = Extract<Command, { type: 'answerVote' }>
type BaseCommandType = 'newGame' | 'orderRoll' | 'roll' | 'endTurn' | 'buy' | 'decline'
type BaseCommand = Extract<Command, { type: BaseCommandType }>
type PickCharacterCommand = Extract<Command, { type: 'pickCharacter' }>
type SetReadyCommand = Extract<Command, { type: 'setReady' }>
type BidCommand = Extract<Command, { type: 'bid' }>
type PassBidCommand = Extract<Command, { type: 'passBid' }>
type BuildCommand = Extract<Command, { type: 'build' }>
type UseCardCommand = Extract<Command, { type: 'useCard' }>
type TileCommand = Extract<Command, { type: 'mortgage' | 'unmortgage' | 'sellBuilding' }>
type ProposeTradeCommand = Extract<Command, { type: 'proposeTrade' }>
type TradeIdCommand = Extract<Command, { type: 'acceptTrade' | 'declineTrade' | 'cancelTrade' }>
type Result = Omit<CommandResult, 'commandId'>
/** Người gửi lệnh: một kết nối, hoặc bot với mã ghế thay mã phiên (CN-13). */
type Actor = Pick<Client, 'sessionId'>
/** Khoản bắt buộc trả, thiếu thì thành nợ (CN-08). */
type DebtReason = Extract<LogReason, 'rent' | 'card' | 'fee' | 'signal'>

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

function isPickCharacter(x: unknown): x is PickCharacterCommand {
  const id = (x as Partial<PickCharacterCommand>).character
  return hasBase(x, 'pickCharacter') && typeof id === 'string' && id.length <= 32
}

function isSetReady(x: unknown): x is SetReadyCommand {
  return hasBase(x, 'setReady') && typeof (x as Partial<SetReadyCommand>).ready === 'boolean'
}

function isBid(x: unknown): x is BidCommand {
  const c = x as Partial<BidCommand>
  return hasBase(x, 'bid') && typeof c.auctionId === 'string' && Number.isInteger(c.amount)
}

function isPassBid(x: unknown): x is PassBidCommand {
  return hasBase(x, 'passBid') && typeof (x as Partial<PassBidCommand>).auctionId === 'string'
}

function isUseCard(x: unknown): x is UseCardCommand {
  const id = (x as Partial<UseCardCommand>).cardId
  return hasBase(x, 'useCard') && typeof id === 'string' && id.length > 0 && id.length <= 32
}

function isTileCommand(x: unknown, type: TileCommand['type']): x is TileCommand {
  const tile = (x as Partial<TileCommand>).tile
  return hasBase(x, type) && Number.isInteger(tile) && (tile as number) >= 0 && (tile as number) < 24
}

function isBuild(x: unknown): x is BuildCommand {
  const tile = (x as Partial<BuildCommand>).tile
  return hasBase(x, 'build') && Number.isInteger(tile) && (tile as number) >= 0 && (tile as number) < 24
}

function isTradeSide(x: unknown): boolean {
  const s = x as { tiles?: unknown; credits?: unknown; cards?: unknown } | null
  return (
    !!s &&
    Array.isArray(s.tiles) &&
    s.tiles.length <= 24 &&
    s.tiles.every((t) => Number.isInteger(t) && t >= 0 && t < 24) &&
    Number.isInteger(s.credits) &&
    (s.credits as number) >= 0 &&
    (s.credits as number) <= 1_000_000 &&
    Array.isArray(s.cards) &&
    s.cards.length <= 8 &&
    s.cards.every((c) => typeof c === 'string' && c.length > 0 && c.length <= 32)
  )
}

function isProposeTrade(x: unknown): x is ProposeTradeCommand {
  const c = x as Partial<ProposeTradeCommand>
  return hasBase(x, 'proposeTrade') && typeof c.to === 'string' && c.to.length <= 64 && isTradeSide(c.give) && isTradeSide(c.get)
}

function isTradeId(x: unknown, type: TradeIdCommand['type']): x is TradeIdCommand {
  const id = (x as Partial<TradeIdCommand>).tradeId
  return hasBase(x, type) && typeof id === 'string' && id.length > 0 && id.length <= 64
}

function isSeatCommand(x: unknown, type: SeatCommand['type']): x is SeatCommand {
  const seat = (x as Partial<SeatCommand>).seat
  return hasBase(x, type) && typeof seat === 'string' && seat.length > 0 && seat.length <= 64
}

function isAnswerVote(x: unknown): x is AnswerVoteCommand {
  const c = x as Partial<AnswerVoteCommand>
  return hasBase(x, 'answerVote') && typeof c.voteId === 'string' && c.voteId.length <= 64 && typeof c.agree === 'boolean'
}

function rollDie(): number {
  return 1 + Math.floor(Math.random() * 6)
}

/**
 * Phòng một ván: phòng chờ (CN-20), chọn người đi trước, chơi theo lượt (CN-02), mua lô và đấu giá kín (CN-03).
 * Luật nằm trong @benden/rules; phòng tạo xúc xắc, giữ giá kín, hẹn giờ và giữ state.
 */
export class GameRoom extends Room<{ state: GameState }> {
  /** Nhiều hơn số ghế: chuyển thiết bị thì hai kết nối cùng có mặt trong chốc lát (CN-12). Giới hạn 4 ghế ở `decideJoin`. */
  maxClients = 8
  state = newGameState()

  /** Kết quả của các lệnh đã xử lý, theo mã lệnh (BR-02). */
  private handled = new Map<string, CommandResult>()
  /** Đứng lô xong (mua, từ chối, đấu giá) thì tung tiếp hay chờ Kết thúc lượt. */
  private rollAgainAfterDecision = false
  /** Giá kín của vòng đấu giá đang chạy; chỉ ở máy chủ (BR-07). 0 là bỏ qua. */
  private bids = new Map<string, number>()
  private auctionTimer: Delayed | undefined
  /** Bộ thẻ sự kiện; chỉ ở máy chủ, không vào state công khai (BR-07). Xáo lại khi vào ván. */
  private deck: Deck = newDeck(Math.random)
  /** Việc còn lại khi đang nợ; null là không nợ (CN-08). */
  private afterDebt: AfterDebt | null = null
  /** Hẹn giờ của đề nghị giao dịch đang chờ (CN-09). */
  private tradeTimer: Delayed | undefined

  /** Nơi lưu ván; `index.ts` đặt trước khi mở cổng. Mặc định không lưu (CN-10). */
  static store: GameStore = new MemoryStore()
  /** Phiên → mã ghế. Ván mới thì mã ghế là mã phiên lúc vào; ván khôi phục thì khác (CN-10). */
  private seats = new Map<string, string>()
  /** Lệnh, hẹn giờ, vào ra phòng chạy lần lượt, để không có hai lần ghi chồng nhau (CN-10). */
  private queue: Promise<void> = Promise.resolve()
  /** Bản lưu đã ghi thành công gần nhất; ghi lỗi thì ván quay về đây (BR-CN10-03). */
  private lastSaved: SaveData | null = null
  /** Chỉ số kinh tế của ván đang chơi và các ván đã xong trong phòng (CN-17). */
  private economy: EconomyLog = { current: null, finished: [] }

  /** Xác minh tài khoản; `index.ts` có thể thay (CN-11). */
  static verifier: Verifier = createVerifier(process.env)
  /** Ghế → tài khoản Supabase (hay `dev:<tên>`); chỉ ở máy chủ, lưu cùng ván (CN-11). */
  private accounts = new Map<string, string>()
  /** Ghế đang giữ 90 giây cho kết nối đã rớt; huỷ khi chủ ghế vào lại bằng kết nối mới (CN-11). */
  private holds = new Map<string, Deferred<Client>>()
  /** Mất kết nối bao lâu thì ghế là vắng, mili giây (BR-CN12-01). */
  static absentMs = RECONNECT_SECONDS * 1000
  /** Hẹn giờ vắng theo ghế (CN-12). */
  private absentTimers = new Map<string, Delayed>()
  /** Nhịp của bot, mili giây (CN-13). */
  static botMs = BOT_MS
  static botAfterRollMs = BOT_AFTER_ROLL_MS
  /** Hẹn giờ cho việc kế tiếp của bot. */
  private botTimer: Delayed | undefined
  /** Lúc ván có lệnh hay người vào gần nhất, để xếp nút Chơi tiếp (CN-11). */
  private lastActivity = Date.now()

  async onCreate(options?: { restore?: SaveData }) {
    // Phát state bằng tay sau khi ghi xong, không theo chu kỳ (BR-CN10-01).
    this.patchRate = null
    const save = options?.restore
    if (!save) {
      this.roomId = await newRoomCode((code) => !!matchMaker.getLocalRoomById(code) || GameRoom.store.hasGame(code))
      return
    }
    // Giữ mã ván cũ để `gameId` trang gửi vẫn khớp; phòng không tự huỷ khi chưa ai vào lại.
    this.roomId = save.gameId
    this.autoDispose = false
    this.restoreFrom(save, true)
    this.lastSaved = save
    for (const r of await GameRoom.store.loadRecentCommands(save.gameId, COMMAND_MEMORY)) this.remember(r)
  }

  /**
   * Xác minh tài khoản rồi xét ghế (BR-CN11-01, BR-CN11-02). Ghế thật được chốt lại trong `onJoin`,
   * trong hàng đợi, vì hai lần vào cùng lúc có thể cùng qua bước này.
   */
  async onAuth(_client: Client, options: Partial<JoinOptions> | undefined, context: AuthContext) {
    let uid: string
    try {
      uid = (await GameRoom.verifier.verify(context.token, options?.name)).uid
    } catch (err) {
      if (err instanceof AuthError) throw new ServerError(JOIN_ERROR_CODES['auth-failed'], 'auth-failed')
      throw err
    }
    this.rejectIfRefused(this.decide(uid))
    return { uid }
  }

  private decide(uid: string): JoinDecision {
    return decideJoin({
      phase: this.state.phase as GamePhase,
      accounts: this.accounts,
      seatCount: this.state.players.size,
      uid,
    })
  }

  private rejectIfRefused(d: JoinDecision) {
    if (d.kind === 'reject') throw new ServerError(JOIN_ERROR_CODES[d.reason], d.reason)
  }

  /** Ván chưa kết thúc mà tài khoản có ghế, cho `GET /games/mine` (CN-11). */
  gameOf(uid: string): { gameId: string; phase: Exclude<GamePhase, 'ended'>; updatedAt: number } | undefined {
    const phase = this.state.phase as GamePhase
    if (phase === 'ended' || ![...this.accounts.values()].includes(uid)) return undefined
    return { gameId: this.roomId, phase, updatedAt: this.lastActivity }
  }

  private seatOf(client: Actor): string {
    return this.seats.get(client.sessionId) ?? client.sessionId
  }

  private enqueue(job: () => void | Promise<void>): Promise<void> {
    const next = this.queue.then(job).catch((err) => console.error(`Lỗi khi xử lý phòng ${this.roomId}:`, err))
    this.queue = next
    return next
  }

  /** Ván cùng phần chỉ máy chủ giữ, để ghi. */
  private snapshotSave(): SaveData {
    return encodeSave({
      gameId: this.roomId,
      state: this.state,
      deck: this.deck,
      bids: this.bids,
      afterDebt: this.afterDebt,
      rollAgainAfterDecision: this.rollAgainAfterDecision,
      accounts: this.accounts,
    })
  }

  /**
   * Ghi ván sau một lệnh hay hẹn giờ rồi mới phát state (BR-CN10-01). Ghi lỗi hay trùng mã lệnh
   * thì ván quay về bản đã lưu (BR-CN10-02, BR-CN10-03). Phòng chờ và ván đang chọn thứ tự thì không lưu (BR-CN10-04).
   */
  private async commit(commandId: string, result: CommandResult): Promise<CommandResult> {
    const phase = this.state.phase as GamePhase
    if (phase === 'lobby' || phase === 'order') {
      this.broadcastPatch()
      this.armBot()
      return result
    }
    const save = this.snapshotSave()
    save.economy = {
      current: trackEconomy(this.economy.current, this.lastSaved?.state ?? null, save.state),
      finished: this.economy.finished,
    }
    let out: CommandResult = result
    try {
      const saved = await GameRoom.store.saveCommand(this.roomId, commandId, this.state.stateVersion, result, save)
      if (saved.saved) {
        this.lastSaved = save
        this.economy = save.economy
      } else {
        this.rollback()
        out = { ...saved.result, duplicate: true }
      }
    } catch (err) {
      console.error(`Không lưu được ván ${this.roomId}, lệnh ${commandId}:`, err)
      this.rollback()
      out = { commandId, ok: false, reason: 'save-failed' }
    }
    this.broadcastPatch()
    this.armBot()
    return out
  }

  private rollback() {
    if (!this.lastSaved) return
    this.restoreFrom(this.lastSaved, false)
    this.clock.setTimeout(() => this.runTimer(`timer:reconcile:${crypto.randomUUID()}`, () => this.reconcile()), RECONCILE_MS)
  }

  /**
   * Đè ván bằng một bản lưu. `fresh`: vừa bật máy chủ, mọi ghế chờ vào lại, đồng hồ đếm lại đủ giờ
   * (BR-CN10-05); không thì giữ kết nối và thời gian còn lại (hoàn tác khi ghi lỗi).
   */
  private restoreFrom(save: SaveData, fresh: boolean) {
    const connected = new Map([...this.state.players.entries()].map(([id, p]) => [id, p.connected]))
    applySnapshot(this.state, save.state, save.seatOrder)
    this.state.round = savedRound(save)
    this.state.players.forEach((p, id) => (p.connected = fresh ? false : (connected.get(id) ?? false)))
    this.deck = { pile: [...save.deck.pile], used: [...save.deck.used] }
    this.bids = new Map(Object.entries(save.bids))
    this.afterDebt = save.afterDebt
    this.rollAgainAfterDecision = save.rollAgainAfterDecision
    this.accounts = new Map(Object.entries(save.accounts))
    this.economy = save.economy ?? { current: null, finished: [] }
    this.autoDispose = this.state.phase === 'ended'

    if (fresh) {
      this.closeVote()
      this.reconcile()
    }
    // Đang tạm dừng: đồng hồ đứng tới khi chạy lại (CN-12).
    if (this.state.pause.reason) return this.stopClocks()

    const now = Date.now()
    const left = (deadline: number, full: number) => (fresh ? full : Math.max(deadline - now, 1000))
    this.auctionTimer?.clear()
    this.auctionTimer = undefined
    const a = this.state.auction
    if (a.id) {
      const ms = left(a.deadline, AUCTION_SECONDS * 1000)
      a.deadline = now + ms
      this.armAuctionTimer(a.id, ms)
    }
    this.tradeTimer?.clear()
    this.tradeTimer = undefined
    const t = this.state.trade
    if (t.id) {
      const ms = left(t.deadline, TRADE_TIMEOUT_MS)
      t.deadline = now + ms
      this.armTradeTimer(t.id, ms)
    }
  }

  /**
   * Việc do kết nối vào ra làm (CN-12): chạy trong hàng đợi; đổi ván thì ghi rồi mới phát, không thì chỉ phát.
   */
  private async applyChange(tag: string, job: () => void) {
    const before = this.state.stateVersion
    job()
    if (this.state.stateVersion === before) {
      this.broadcastPatch()
      this.armBot()
      return
    }
    const commandId = `${tag}:${this.state.stateVersion}`
    await this.commit(commandId, { commandId, ok: true })
  }

  /** Việc do hẹn giờ của máy chủ làm: cũng chạy lần lượt và ghi như một lệnh (AC-10). */
  private runTimer(commandId: string, job: () => void) {
    void this.enqueue(async () => {
      const before = this.state.stateVersion
      job()
      if (this.state.stateVersion !== before) await this.commit(commandId, { commandId, ok: true })
    })
  }

  private armAuctionTimer(id: string, ms: number) {
    this.auctionTimer = this.clock.setTimeout(() => this.runTimer(`timer:auction:${id}`, () => this.closeAuction(id)), ms)
  }

  private armTradeTimer(id: string, ms: number) {
    this.tradeTimer = this.clock.setTimeout(
      () =>
        this.runTimer(`timer:trade:${id}`, () => {
          // Hết giờ tính là từ chối; chỉ chốt đúng đề nghị đã hẹn (BR-CN09-05).
          if (this.state.trade.id !== id || this.state.pause.reason) return
          this.closeTrade('expired')
          this.state.stateVersion++
        }),
      ms,
    )
  }

  messages = {
    pickCharacter: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPickCharacter(payload), (cmd) => this.pickCharacter(client, cmd as PickCharacterCommand)),
    setReady: (client: Client, payload: unknown) =>
      this.handle(client, payload, isSetReady(payload), (cmd) => this.setReady(client, cmd as SetReadyCommand)),
    newGame: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'newGame'), () => this.newGame(client)),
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
    useCard: (client: Client, payload: unknown) =>
      this.handle(client, payload, isUseCard(payload), (cmd) => this.useCard(client, cmd as UseCardCommand)),
    payJail: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'payJail'), (cmd) => this.payJail(client, cmd)),
    mortgage: (client: Client, payload: unknown) =>
      this.handle(client, payload, isTileCommand(payload, 'mortgage'), (cmd) => this.mortgage(client, cmd as TileCommand)),
    unmortgage: (client: Client, payload: unknown) =>
      this.handle(client, payload, isTileCommand(payload, 'unmortgage'), (cmd) => this.unmortgage(client, cmd as TileCommand)),
    sellBuilding: (client: Client, payload: unknown) =>
      this.handle(client, payload, isTileCommand(payload, 'sellBuilding'), (cmd) => this.sellBuilding(client, cmd as TileCommand)),
    proposeTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isProposeTrade(payload), (cmd) => this.proposeTrade(client, cmd as ProposeTradeCommand)),
    acceptTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isTradeId(payload, 'acceptTrade'), (cmd) => this.answerTrade(client, cmd as TradeIdCommand, true)),
    declineTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isTradeId(payload, 'declineTrade'), (cmd) => this.answerTrade(client, cmd as TradeIdCommand, false)),
    cancelTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isTradeId(payload, 'cancelTrade'), (cmd) => this.cancelTrade(client, cmd as TradeIdCommand)),
    build: (client: Client, payload: unknown) =>
      this.handle(client, payload, isBuild(payload), (cmd) => this.build(client, cmd as BuildCommand)),
    requestPause: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'requestPause'), () => this.requestPause(client)),
    requestRemove: (client: Client, payload: unknown) =>
      this.handle(client, payload, isSeatCommand(payload, 'requestRemove'), (cmd) => this.requestRemove(client, cmd as SeatCommand)),
    requestBot: (client: Client, payload: unknown) =>
      this.handle(client, payload, isSeatCommand(payload, 'requestBot'), (cmd) => this.requestBot(client, cmd as SeatCommand)),
    answerVote: (client: Client, payload: unknown) =>
      this.handle(client, payload, isAnswerVote(payload), (cmd) => this.answerVote(client, cmd as AnswerVoteCommand)),
    resume: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'resume'), () => this.resume(client)),
    surrender: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'surrender'), () => this.surrender(client)),
  }

  /** Kiểm hình dạng lệnh, chống trùng commandId, rồi chạy lệnh và trả kết quả. */
  private handle(client: Client, payload: unknown, valid: boolean, run: (cmd: Command) => Result) {
    this.enqueue(async () => {
      if (!valid) {
        // Trả lại đúng mã lệnh nếu có, để người gửi ghép được kết quả với lệnh của mình.
        const raw = (payload as { commandId?: unknown } | null)?.commandId
        const commandId = typeof raw === 'string' && raw.length <= 64 ? raw : ''
        return this.reply(client, { commandId, ok: false, reason: 'bad-command' })
      }
      const cmd = payload as Command
      const seen = this.handled.get(cmd.commandId)
      if (seen) return this.reply(client, { ...seen, duplicate: true })

      // Chỉ lệnh và lần vào của người chơi tính là hoạt động: hẹn giờ vắng của ván bỏ dở không được
      // đẩy ván đó lên trước ván vừa chơi ở nút Chơi tiếp (CN-12).
      this.lastActivity = Date.now()
      const before = this.state.stateVersion
      // Ván đã kết thúc: chỉ còn Chơi ván mới (BR-CN08-07, BR-CN20-04).
      const over = this.state.phase === 'ended' && cmd.type !== 'newGame'
      const paused = this.state.pause.reason !== '' && !PAUSE_COMMANDS.has(cmd.type)
      const outcome: Result = over ? { ok: false, reason: 'game-over' } : paused ? { ok: false, reason: 'paused' } : run(cmd)
      let result: CommandResult = { commandId: cmd.commandId, ...outcome }
      // Lệnh làm đổi ván: ghi rồi mới phát (BR-CN10-01). Lệnh bị từ chối không đổi ván, không ghi.
      if (this.state.stateVersion !== before) result = await this.commit(cmd.commandId, result)
      if (result.reason !== 'save-failed') this.remember(result)
      this.reply(client, result)
    })
  }

  // ---------- Phòng chờ (CN-20) ----------

  private pickCharacter(client: Client, cmd: PickCharacterCommand): Result {
    if (this.state.phase !== 'lobby') return { ok: false, reason: 'wrong-phase' }
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    const taken = [...this.state.players.entries()].filter(([id]) => id !== seat).map(([, p]) => p.character)
    const picked = checkPick({ character: cmd.character, taken, ready: player.ready })
    if (!picked.ok) return picked
    player.character = cmd.character
    this.state.stateVersion++
    return { ok: true }
  }

  private setReady(client: Client, cmd: SetReadyCommand): Result {
    if (this.state.phase !== 'lobby') return { ok: false, reason: 'wrong-phase' }
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    player.ready = cmd.ready
    this.tryStart()
    this.state.stateVersion++
    return { ok: true }
  }

  /** Mọi ghế sẵn sàng thì sang bước tung chọn người đi trước (BR-CN20-01). */
  private tryStart() {
    if (this.state.phase === 'lobby' && canStart([...this.state.players.values()])) {
      this.state.phase = 'order' satisfies GamePhase
    }
  }

  /** Ván đã kết thúc: cả nhóm về phòng chờ của chính phòng này (BR-CN20-04). */
  private newGame(client: Client): Result {
    if (this.state.phase !== 'ended') return { ok: false, reason: 'wrong-phase' }
    if (!this.state.players.has(this.seatOf(client))) return { ok: false, reason: 'no-seat' }
    // Người đã rời hẳn không còn sự kiện nào bỏ ghế của họ; để lại thì ghế đó chặn ván mới.
    for (const [seat, p] of [...this.state.players.entries()]) {
      if (!p.connected && !this.holds.has(seat)) this.removeSeat(seat)
    }
    this.backToLobby()
    return { ok: true }
  }

  private backToLobby() {
    resetToLobby(this.state)
    this.bids.clear()
    this.afterDebt = null
    this.rollAgainAfterDecision = false
    this.clearAbsentTimers()
    // Bản lưu là của ván cũ: giữ lại thì lần ghi lỗi đầu tiên đưa phòng về ván cũ.
    this.lastSaved = null
    const { current, finished } = this.economy
    this.economy = { current: null, finished: current ? [...finished, current] : finished }
    // Phòng khôi phục không tự huỷ; ở phòng chờ thì trống là đóng như phòng thường.
    this.autoDispose = true
  }

  private removeSeat(seat: string) {
    this.state.players.delete(seat)
    this.accounts.delete(seat)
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
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    if (this.state.players.size < MIN_PLAYERS) return { ok: false, reason: 'not-enough-players' }
    if (player.orderRoll > 0 || !this.contenders().includes(this.seatOf(client))) {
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
    const order = turnOrder(seats, outcome.first)
    this.state.order.push(...order)
    // Tiền đầu ván, không phải một khoản thu chi, nên không có dòng nhật ký.
    order.forEach((id, i) => (this.state.players.get(id)!.credits = startCredits(i)))
    this.state.turn = outcome.first
    this.state.round = 1
    this.state.turnStep = 'roll' satisfies TurnStep
    this.state.phase = 'playing' satisfies GamePhase
    this.deck = newDeck(Math.random)
    // Mọi người rời thì ván vẫn còn để vào lại (CN-12, AC-11); ghế đang rớt thì bắt đầu tính giờ vắng.
    this.autoDispose = false
    this.reconcile()
    // Không khoá phòng: người đã có ghế vẫn vào lại bằng link mời; người mới bị `decideJoin` từ chối (CN-11).
  }

  // ---------- Lượt (CN-02) ----------

  /** Kiểm chung cho lệnh của người tới lượt: đúng giai đoạn, đúng người, đúng phiên bản. */
  private checkTurn(client: Actor, cmd: Command): Result | null {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    if (this.seatOf(client) !== this.state.turn) return { ok: false, reason: 'not-your-turn' }
    if (cmd.stateVersion !== this.state.stateVersion) return { ok: false, reason: 'stale-state' }
    // Đề nghị giao dịch đang chờ: người đề nghị chỉ huỷ được (BR-CN09-05).
    if (this.state.trade.id) return { ok: false, reason: 'trade-pending' }
    return null
  }

  /**
   * Bước `buy` / `auction` chặn tung và Kết thúc lượt (AC-14 của CN-03); bước `debt` chặn mọi lệnh
   * trừ thế chấp, bán công trình (`allowDebt`) (BR-05).
   */
  private pendingDecision(allowDebt = false): Result | null {
    if (this.state.turnStep === 'buy') return { ok: false, reason: 'must-decide' }
    if (this.state.turnStep === 'auction') return { ok: false, reason: 'auction-running' }
    if (this.state.turnStep === 'debt' && !allowDebt) return { ok: false, reason: 'in-debt' }
    return null
  }

  private roll(client: Actor, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    if (this.state.turnStep !== 'roll') return { ok: false, reason: 'must-end-turn' }
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }

    const dice: Dice = [rollDie(), rollDie()]
    this.setLastRoll(dice)
    if (player.signalLost) this.rollWhileLost(this.seatOf(client), player, dice)
    else {
      const r = takeRoll(player, dice)
      player.position = r.position
      player.credits = r.credits
      player.doubles = r.doubles
      if (r.passedSalary) this.log('', this.seatOf(client), SALARY, 'salary')
      if (r.signalLost) {
        // Đứng ô 22 hay đôi lần thứ ba: vào ô 09, hết lượt, không xét ô (BR-CN06-02).
        this.enterSignalLost(this.seatOf(client), player, r.reason ?? 'transfer')
      } else {
        this.rollAgainAfterDecision = r.rollAgain
        this.resolveLanding(this.seatOf(client), r.position)
      }
    }
    this.state.stateVersion++
    return { ok: true }
  }

  /** Xử lý ô vừa đứng sau khi đi: chào mua lô vô chủ, hoặc thu thuê rồi xong ô. Lương đã cộng trước. */
  private resolveLanding(playerId: string, tile: number) {
    const owner = this.state.owners.get(String(tile))
    if (priceOf(tile) !== null && owner === undefined) {
      this.state.turnStep = 'buy' satisfies TurnStep
      return
    }
    let settled = true
    if (owner !== undefined && owner !== playerId) settled = this.collectRent(playerId, tile)
    else if (EVENT_TILES.includes(tile)) settled = this.drawCard(playerId)
    else if (tile === INFRA_TILE) settled = this.chargeFee(playerId)
    if (settled) this.finishLanding()
  }

  // ---------- Trả nợ, thế chấp, phá sản (CN-08) ----------

  private holdings(): Holdings {
    const bank = this.state.bank
    return {
      owners: Object.fromEntries(this.state.owners.entries()),
      levels: Object.fromEntries(this.state.levels.entries()),
      mortgaged: Object.fromEntries(this.state.mortgaged.entries()),
      bank: { houses: bank.houses, hotels: bank.hotels },
    }
  }

  private applyHoldings(h: Holdings) {
    const sync = <T>(map: MapSchema<T>, next: Record<string, T>) => {
      for (const key of [...map.keys()]) if (!(key in next)) map.delete(key)
      for (const [key, value] of Object.entries(next)) if (map.get(key) !== value) map.set(key, value)
    }
    sync(this.state.owners, h.owners)
    sync(this.state.levels, h.levels)
    sync(this.state.mortgaged, h.mortgaged)
    this.state.bank.houses = h.bank.houses
    this.state.bank.hotels = h.bank.hotels
  }

  /**
   * Người nợ phải trả `amount` cho `creditorId` (rỗng là ngân hàng) (BR-CN08-05): đủ CR thì trả ngay và trả true;
   * bán hết đủ trả thì mở nợ, nhớ việc còn lại; không thì phá sản. Hai trường hợp sau trả false.
   */
  private charge(debtorId: string, creditorId: string, amount: number, reason: DebtReason, next: AfterDebt): boolean {
    const debtor = this.state.players.get(debtorId)
    if (!debtor) return true
    const h = this.holdings()
    const value = liquidationValue(debtorId, debtor.credits, h.owners, h.levels, h.mortgaged)
    switch (settleCharge(debtor.credits, amount, value)) {
      case 'pay':
        debtor.credits -= amount
        if (creditorId) this.state.players.get(creditorId)!.credits += amount
        this.log(debtorId, creditorId, amount, reason, reason === 'rent' ? debtor.position : -1)
        this.markPaid(reason, amount)
        return true
      case 'debt': {
        const d = this.state.debt
        d.debtor = debtorId
        d.creditor = creditorId
        d.amount = amount
        d.reason = reason
        this.afterDebt = next
        this.state.turnStep = 'debt' satisfies TurnStep
        return false
      }
      case 'bankrupt':
        this.declareBankrupt(debtorId, creditorId)
        return false
    }
  }

  /** Ghi một dòng nhật ký (BR-08): `from` trả `to`, rỗng là ngân hàng. Gọi ở mọi chỗ đổi CR. */
  private log(from: string, to: string, amount: number, reason: LogReason, tile = -1) {
    addLog(this.state, { from, to, amount, reason, tile })
  }

  /** Ghi số đã trả lên dòng thuê, thẻ, phí hay Mất tín hiệu gần nhất. */
  private markPaid(reason: string, amount: number) {
    if (reason === 'rent') this.state.lastRent.paid = amount
    else if (reason === 'card') this.state.lastCard.paid = amount
    else if (reason === 'fee') this.state.lastFee.paid = amount
    else if (reason === 'signal') this.state.lastSignal.paid = amount
  }

  /** Đang nợ mà CR đã đủ thì tự trả hết rồi làm tiếp việc còn lại (BR-CN08-05). */
  private trySettleDebt() {
    const d = this.state.debt
    const debtor = this.state.players.get(d.debtor)
    if (this.state.turnStep !== 'debt' || !debtor || debtor.credits < d.amount) return
    debtor.credits -= d.amount
    if (d.creditor) this.state.players.get(d.creditor)!.credits += d.amount
    this.log(d.debtor, d.creditor, d.amount, d.reason as DebtReason, d.reason === 'rent' ? debtor.position : -1)
    this.markPaid(d.reason, d.amount)
    const next = this.afterDebt
    const debtorId = d.debtor
    this.clearDebt()
    if (next === null || next === 'finish') this.finishLanding()
    else this.resolveLanding(debtorId, next.tile)
  }

  private clearDebt() {
    const d = this.state.debt
    d.debtor = ''
    d.creditor = ''
    d.amount = 0
    d.reason = ''
    this.afterDebt = null
  }

  /** Phá sản (BR-CN08-06, -07): chia tài sản, ra khỏi thứ tự lượt; còn một người thì kết thúc ván. */
  private declareBankrupt(playerId: string, creditorId: string, reason: '' | 'surrender' | 'removed' = '') {
    const player = this.state.players.get(playerId)
    if (!player) return
    const r = bankrupt(playerId, creditorId, player.credits, this.holdings())
    this.applyHoldings(r.holdings)
    if (creditorId) this.state.players.get(creditorId)!.credits += r.toCreditor
    this.log(playerId, creditorId, player.credits, reason || 'bankrupt')
    // Nửa phí công trình là ngân hàng trả thẳng cho chủ nợ (BR-CN08-06).
    if (creditorId && r.toCreditor > player.credits) this.log('', creditorId, r.toCreditor - player.credits, 'bankrupt')
    player.credits = 0
    player.bankrupt = true
    player.absent = false
    player.bot = false
    player.signalLost = false
    player.signalTries = 0
    for (const card of player.cards) this.deck = returnCard(this.deck, card)
    player.cards.clear()
    this.state.lastBankrupt.player = playerId
    this.state.lastBankrupt.creditor = creditorId
    this.state.lastBankrupt.reason = reason
    // Người ngoài lượt rời ván thì nợ và quyền tung tiếp của người đang tới lượt giữ nguyên (CN-12, AC-17).
    if (this.state.turn === playerId || this.state.debt.debtor === playerId) {
      this.clearDebt()
      this.rollAgainAfterDecision = false
    }

    const order = [...this.state.order]
    const remaining = order.filter((id) => id !== playerId)
    const winner = winnerOf(remaining)
    if (this.state.turn === playerId) this.passTurn(order, !winner)
    this.state.order.clear()
    this.state.order.push(...remaining)
    if (winner) {
      this.state.winner = winner
      this.state.phase = 'ended' satisfies GamePhase
      this.state.turnStep = 'end' satisfies TurnStep
      // Ván xong: không còn chờ ai, phòng trống thì đóng như thường (CN-12).
      this.clearAbsentTimers()
      this.closeVote()
      this.state.pause.reason = ''
      this.state.players.forEach((p) => {
        p.absent = false
        p.bot = false
      })
      this.autoDispose = true
    }
  }

  /** Thế chấp, bán công trình: lượt mình, bước `roll`, `end` hoặc `debt` (BR-CN08-04). */
  private checkAssetTurn(client: Actor, cmd: Command): Result | null {
    return this.checkTurn(client, cmd) ?? this.pendingDecision(true)
  }

  private mortgage(client: Actor, cmd: TileCommand): Result {
    const denied = this.checkAssetTurn(client, cmd)
    if (denied) return denied
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    const h = this.holdings()
    const r = checkMortgage(cmd.tile, this.seatOf(client), h.owners, h.levels, h.mortgaged)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits += r.value
    this.log('', this.seatOf(client), r.value, 'mortgage', cmd.tile)
    this.state.mortgaged.set(String(cmd.tile), true)
    this.trySettleDebt()
    this.state.stateVersion++
    return { ok: true }
  }

  private unmortgage(client: Client, cmd: TileCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    const h = this.holdings()
    const r = checkUnmortgage(cmd.tile, this.seatOf(client), player.credits, h.owners, h.mortgaged)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits -= r.cost
    this.log(this.seatOf(client), '', r.cost, 'unmortgage', cmd.tile)
    this.state.mortgaged.delete(String(cmd.tile))
    this.state.stateVersion++
    return { ok: true }
  }

  private sellBuilding(client: Actor, cmd: TileCommand): Result {
    const denied = this.checkAssetTurn(client, cmd)
    if (denied) return denied
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    const h = this.holdings()
    const r = checkSell(cmd.tile, this.seatOf(client), h.owners, h.levels, h.bank)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits += r.refund
    this.log('', this.seatOf(client), r.refund, 'sell', cmd.tile)
    if (r.level > 0) this.state.levels.set(String(cmd.tile), r.level)
    else this.state.levels.delete(String(cmd.tile))
    this.state.bank.houses = r.bank.houses
    this.state.bank.hotels = r.bank.hotels
    this.trySettleDebt()
    this.state.stateVersion++
    return { ok: true }
  }

  // ---------- Thẻ sự kiện và phí hạ tầng (CN-07) ----------

  /** Rút lá trên cùng và áp ngay; Thẻ thông hành thì giữ lại (BR-CN07-02, -03). */
  private drawCard(playerId: string): boolean {
    const player = this.state.players.get(playerId)
    if (!player) return true
    const { card, deck } = draw(this.deck, Math.random)
    const levels = [...this.state.owners.entries()]
      .filter(([, owner]) => owner === playerId)
      .map(([tile]) => this.state.levels.get(tile) ?? 0)
    const e = cardEffect(card, player.credits, levels)
    if (e.keep) {
      player.cards.push(card)
      this.deck = deck
    } else this.deck = returnCard(deck, card)
    const last = this.state.lastCard
    last.player = playerId
    last.card = card
    last.amount = e.amount
    last.paid = 0
    // Lá Bảo trì: thiếu CR thì vào bảng trả nợ (BR-CN08-05), không trả từng phần.
    if (cardKind(card) === 'maintenance') return e.amount === 0 || this.charge(playerId, '', e.amount, 'card', 'finish')
    player.credits = e.credits
    if (e.amount > 0) this.log('', playerId, e.amount, 'card')
    return true
  }

  /** Ô 15: trả Phí hạ tầng cho ngân hàng; thiếu thì vào bảng trả nợ (BR-CN07-01, BR-CN08-05). */
  private chargeFee(playerId: string): boolean {
    const last = this.state.lastFee
    last.player = playerId
    last.fee = INFRA_FEE
    last.paid = 0
    return this.charge(playerId, '', INFRA_FEE, 'fee', 'finish')
  }

  /** Dùng Thẻ thông hành để ra khỏi Mất tín hiệu, trước khi tung (BR-CN07-04). */
  private useCard(client: Client, cmd: UseCardCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    if (this.state.turnStep !== 'roll') return { ok: false, reason: 'must-end-turn' }
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    if (!player.signalLost) return { ok: false, reason: 'not-signal-lost' }
    const r = usePass([...player.cards], cmd.cardId, this.deck)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.cards.clear()
    player.cards.push(...r.held)
    this.deck = r.deck
    player.signalLost = false
    player.signalTries = 0
    this.setLastSignal(this.seatOf(client), 'card', 0, 0, 0)
    this.state.stateVersion++
    return { ok: true }
  }

  // ---------- Mất tín hiệu (CN-06) ----------

  private enterSignalLost(playerId: string, player: PlayerState, reason: 'transfer' | 'triple-double') {
    player.signalLost = true
    player.signalTries = 0
    this.rollAgainAfterDecision = false
    this.setLastSignal(playerId, reason, 0, 0, 0)
    this.log(playerId, '', 0, reason)
    this.state.turnStep = 'end' satisfies TurnStep
  }

  /** Tung khi Mất tín hiệu: ra đôi hay trượt lần 3 thì đi và xử lý ô, không tung tiếp; trượt lần 1, 2 thì hết lượt. */
  private rollWhileLost(playerId: string, player: PlayerState, dice: Dice) {
    const r = rollWhileLost({ position: player.position, credits: player.credits, tries: player.signalTries }, dice)
    player.credits = r.credits
    player.signalTries = r.tries
    player.doubles = 0
    this.rollAgainAfterDecision = false
    if (!r.released) {
      this.setLastSignal(playerId, 'failed', r.tries, 0, 0)
      this.state.turnStep = 'end' satisfies TurnStep
      return
    }
    player.signalLost = false
    player.position = r.position
    if (r.passedSalary) this.log('', playerId, SALARY, 'salary')
    if (r.reason === 'forced' && r.paid < SIGNAL_FEE) {
      // Thiếu 50 CR ở lần trượt thứ ba: hoàn phần đã trừ, mở nợ đủ 50; quân đã đi, trả xong mới xử lý ô (BR-CN08-05).
      player.credits += r.paid
      this.setLastSignal(playerId, r.reason, 0, 0, SIGNAL_FEE)
      if (this.charge(playerId, '', SIGNAL_FEE, 'signal', { tile: r.position })) this.resolveLanding(playerId, r.position)
      return
    }
    if (r.paid > 0) this.log(playerId, '', r.paid, 'signal')
    this.setLastSignal(playerId, r.reason, 0, r.paid, r.reason === 'forced' ? SIGNAL_FEE : 0)
    this.resolveLanding(playerId, r.position)
  }

  private payJail(client: Client, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    if (this.state.turnStep !== 'roll') return { ok: false, reason: 'must-end-turn' }
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    if (!player.signalLost) return { ok: false, reason: 'not-signal-lost' }
    const r = payToLeave(player.credits)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits = r.credits
    player.signalLost = false
    player.signalTries = 0
    this.log(this.seatOf(client), '', SIGNAL_FEE, 'signal')
    this.setLastSignal(this.seatOf(client), 'paid', 0, SIGNAL_FEE, SIGNAL_FEE)
    this.state.stateVersion++
    return { ok: true }
  }

  private setLastSignal(player: string, reason: string, tries: number, paid: number, fee: number) {
    const s = this.state.lastSignal
    s.player = player
    s.reason = reason
    s.tries = tries
    s.paid = paid
    s.fee = fee
  }

  /** Máy chủ tự thu thuê: trừ người đứng, cộng chủ; thiếu thì vào bảng trả nợ (BR-CN04-05, BR-CN08-05). Lô thế chấp không thu. */
  private collectRent(payerId: string, tile: number): boolean {
    const h = this.holdings()
    const due = rentOf(tile, h.owners, h.levels, h.mortgaged, this.state.round)
    if (!due || !this.state.players.get(payerId)) return true
    const last = this.state.lastRent
    last.tile = tile
    last.payer = payerId
    last.owner = due.owner
    last.rent = due.rent
    last.paid = 0
    last.doubled = due.doubled
    last.ferries = due.ferries
    last.level = due.level
    last.late = rentFactor(this.state.round) > 1
    return this.charge(payerId, due.owner, due.rent, 'rent', 'finish')
  }

  /** Xong việc ở ô vừa đứng: ra đôi thì tung tiếp, không thì chờ Kết thúc lượt. */
  private finishLanding() {
    this.state.turnStep = (this.rollAgainAfterDecision ? 'roll' : 'end') satisfies TurnStep
    this.rollAgainAfterDecision = false
  }

  private endTurn(client: Actor, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    if (this.state.turnStep !== 'end') return { ok: false, reason: 'must-roll' }

    const player = this.state.players.get(this.seatOf(client))
    if (player) player.doubles = 0
    const order = [...this.state.order]
    this.passTurn(order)
    this.state.stateVersion++
    return { ok: true }
  }

  /** Chuyển lượt sang người kế trong `order` (thứ tự trước khi loại ai); quay về đầu thì sang vòng mới (CN-24). */
  private passTurn(order: readonly string[], countRound = true) {
    const from = this.state.turn
    const to = order[(order.indexOf(from) + 1) % order.length] ?? ''
    if (countRound && startsNewRound(order, from, to)) this.state.round++
    this.state.turn = to
    this.state.turnStep = 'roll' satisfies TurnStep
  }

  // ---------- Xây nhà và khách sạn (CN-05) ----------

  /** Xây một cấp ở lô của mình, khi chưa tung hoặc đã tung xong; không đổi `turnStep` (BR-CN05-04). */
  private build(client: Client, cmd: BuildCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }

    const bank = this.state.bank
    const r = checkBuild(
      cmd.tile,
      this.seatOf(client),
      player.credits,
      Object.fromEntries(this.state.owners.entries()),
      Object.fromEntries(this.state.levels.entries()),
      { houses: bank.houses, hotels: bank.hotels },
      Object.fromEntries(this.state.mortgaged.entries()),
    )
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits -= r.cost
    this.log(this.seatOf(client), '', r.cost, 'build', cmd.tile)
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
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }

    const r = purchase(player.credits, player.position)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits = r.credits
    this.state.owners.set(String(player.position), this.seatOf(client))
    this.log(this.seatOf(client), '', priceOf(player.position) ?? 0, 'buy', player.position)
    this.finishLanding()
    this.state.stateVersion++
    return { ok: true }
  }

  private decline(client: Actor, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd)
    if (denied) return denied
    if (this.state.turnStep !== 'buy') return { ok: false, reason: 'no-offer' }
    const player = this.state.players.get(this.seatOf(client))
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
    this.armAuctionTimer(a.id, AUCTION_SECONDS * 1000)
  }

  /** Bỏ giá kín (`bid`) hoặc bỏ qua (`passBid`). Không kiểm stateVersion, kiểm mã phiên đấu. */
  private submitBid(client: Actor, cmd: BidCommand | PassBidCommand): Result {
    const a = this.state.auction
    if (!a.id || cmd.auctionId !== a.id) return { ok: false, reason: 'no-auction' }
    if (!a.bidders.includes(this.seatOf(client))) return { ok: false, reason: 'not-in-auction' }
    if (this.bids.has(this.seatOf(client))) return { ok: false, reason: 'already-bid' }

    let amount = 0
    if (cmd.type === 'bid') {
      const player = this.state.players.get(this.seatOf(client))
      if (!player) return { ok: false, reason: 'no-seat' }
      if (cmd.amount < MIN_BID) return { ok: false, reason: 'bid-too-low' }
      if (cmd.amount > player.credits) return { ok: false, reason: 'not-enough-credits' }
      amount = cmd.amount
    }
    this.bids.set(this.seatOf(client), amount)
    a.submitted.push(this.seatOf(client))
    if (a.bidders.every((id) => this.bids.has(id))) this.closeAuction(a.id)
    this.state.stateVersion++
    return { ok: true }
  }

  /** Chốt vòng đấu giá đúng một lần: hết giờ hoặc khi mọi người đã gửi. */
  private closeAuction(id: string) {
    const a = this.state.auction
    // Hẹn giờ có thể đã nổ và xếp hàng ngay trước khi tạm dừng (CN-12).
    if (!a.id || a.id !== id || this.state.pause.reason) return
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
        this.log(outcome.winner, '', outcome.price, 'auction', tile)
        this.state.owners.set(String(tile), outcome.winner)
        result.winner = outcome.winner
        result.price = outcome.price
      }
    }

    this.clearAuction()
    this.finishLanding()
    this.state.stateVersion++
  }

  // ---------- Giao dịch giữa người chơi (CN-09) ----------

  /** Tài sản hiện tại cho `checkTrade`, `applyTrade`; `active` là người chưa phá sản. */
  private tradeAssets() {
    const credits: Record<string, number> = {}
    const cards: Record<string, string[]> = {}
    this.state.players.forEach((p, id) => {
      credits[id] = p.credits
      cards[id] = [...p.cards]
    })
    return {
      owners: Object.fromEntries(this.state.owners.entries()),
      levels: Object.fromEntries(this.state.levels.entries()),
      credits,
      cards,
      active: [...this.state.order],
    }
  }

  /** Đề nghị đang chờ, dạng hàm luật. */
  private pendingOffer(): TradeOffer {
    const t = this.state.trade
    return {
      from: t.from,
      to: t.to,
      give: { tiles: [...t.giveTiles], credits: t.giveCredits, cards: [...t.giveCards] },
      get: { tiles: [...t.getTiles], credits: t.getCredits, cards: [...t.getCards] },
    }
  }

  /** Gửi đề nghị: lượt mình, bước `roll`, `end`, `debt`, mỗi lúc một đề nghị (BR-CN09-04). */
  private proposeTrade(client: Client, cmd: ProposeTradeCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision(true)
    if (denied) return denied
    const offer: TradeOffer = {
      from: this.seatOf(client),
      to: cmd.to,
      give: { tiles: [...cmd.give.tiles], credits: cmd.give.credits, cards: [...cmd.give.cards] },
      get: { tiles: [...cmd.get.tiles], credits: cmd.get.credits, cards: [...cmd.get.cards] },
    }
    // Bot không giao dịch thay người vắng (BR-CN13-02).
    if (this.state.players.get(cmd.to)?.bot) return { ok: false, reason: 'seat-is-bot' }
    const check = checkTrade(offer, this.tradeAssets())
    if (!check.ok) return { ok: false, reason: check.reason }

    const t = this.state.trade
    const id = `${this.roomId}-t${this.state.stateVersion}-${Date.now()}`
    t.from = offer.from
    t.to = offer.to
    t.giveTiles.clear()
    t.giveTiles.push(...offer.give.tiles)
    t.giveCredits = offer.give.credits
    t.giveCards.clear()
    t.giveCards.push(...offer.give.cards)
    t.getTiles.clear()
    t.getTiles.push(...offer.get.tiles)
    t.getCredits = offer.get.credits
    t.getCards.clear()
    t.getCards.push(...offer.get.cards)
    t.deadline = Date.now() + TRADE_TIMEOUT_MS
    t.id = id
    this.tradeTimer?.clear()
    this.armTradeTimer(id, TRADE_TIMEOUT_MS)
    this.state.stateVersion++
    return { ok: true }
  }

  /** Người được đề nghị đồng ý hay từ chối; không cần tới lượt, không kiểm `stateVersion`. */
  private answerTrade(client: Client, cmd: TradeIdCommand, accept: boolean): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const t = this.state.trade
    if (!t.id || t.id !== cmd.tradeId) return { ok: false, reason: 'no-trade' }
    if (this.seatOf(client) !== t.to) return { ok: false, reason: 'not-trade-target' }
    if (!accept) {
      this.closeTrade('declined')
      this.state.stateVersion++
      return { ok: true }
    }
    // Kiểm lại với tài sản hiện tại rồi mới chuyển, một lần (BR-CN09-06).
    const offer = this.pendingOffer()
    const assets = this.tradeAssets()
    if (!checkTrade(offer, assets).ok) {
      this.closeTrade('invalid')
      this.state.stateVersion++
      return { ok: false, reason: 'trade-invalid' }
    }
    const r = applyTrade(offer, assets)
    this.applyHoldings({ ...this.holdings(), owners: r.owners })
    for (const id of [offer.from, offer.to]) {
      const p = this.state.players.get(id)
      if (!p) continue
      p.credits = r.credits[id] ?? p.credits
      p.cards.clear()
      p.cards.push(...(r.cards[id] ?? []))
    }
    if (offer.give.credits > 0) this.log(offer.from, offer.to, offer.give.credits, 'trade')
    if (offer.get.credits > 0) this.log(offer.to, offer.from, offer.get.credits, 'trade')
    this.closeTrade('accepted')
    // Người đề nghị đang nợ mà giờ đủ CR thì tự trả (CN-08).
    this.trySettleDebt()
    this.state.stateVersion++
    return { ok: true }
  }

  private cancelTrade(client: Client, cmd: TradeIdCommand): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const t = this.state.trade
    if (!t.id || t.id !== cmd.tradeId) return { ok: false, reason: 'no-trade' }
    if (this.seatOf(client) !== t.from) return { ok: false, reason: 'not-trade-owner' }
    this.closeTrade('cancelled')
    this.state.stateVersion++
    return { ok: true }
  }

  /** Đóng đề nghị đang chờ, ghi kết quả gần nhất, huỷ hẹn giờ. */
  private closeTrade(result: 'accepted' | 'declined' | 'cancelled' | 'expired' | 'invalid') {
    const t = this.state.trade
    const last = this.state.lastTrade
    last.id = t.id
    last.from = t.from
    last.to = t.to
    last.result = result
    t.id = ''
    t.from = ''
    t.to = ''
    t.giveTiles.clear()
    t.giveCredits = 0
    t.giveCards.clear()
    t.getTiles.clear()
    t.getCredits = 0
    t.getCards.clear()
    t.deadline = 0
    this.tradeTimer?.clear()
    this.tradeTimer = undefined
  }

  // ---------- Vắng, tạm dừng, rời ván (CN-12) ----------

  private clearAbsentTimers() {
    this.absentTimers.forEach((t) => t.clear())
    this.absentTimers.clear()
  }

  /** Ghế mất kết nối: đang chơi thì bắt đầu tính giờ vắng, phiếu tính lại trên người còn kết nối. */
  private connectionLost(seat: string) {
    const player = this.state.players.get(seat)
    if (!player) return
    player.connected = false
    // Người vắng không được tính là sẵn sàng (CN-20, AC-11).
    player.ready = false
    this.reconcile()
    this.settleVote()
  }

  /** Ghế có kết nối lại: hết vắng, đủ mặt thì ván chạy tiếp (AC-09). */
  private connectionBack(seat: string) {
    const player = this.state.players.get(seat)
    if (!player) return
    player.connected = true
    this.reconcile()
    this.settleVote()
  }

  /**
   * Đưa cờ vắng, hẹn giờ và lý do tạm dừng về khớp với kết nối thật. Gọi sau mỗi lần vào ra, khi bật máy chủ,
   * và sau khi ghi lỗi (ván vừa quay về bản cũ).
   */
  private reconcile() {
    if (this.state.phase !== 'playing') return
    for (const seat of this.state.order) {
      const p = this.state.players.get(seat)
      if (!p) continue
      if (p.connected) {
        this.absentTimers.get(seat)?.clear()
        this.absentTimers.delete(seat)
        if (p.absent) {
          p.absent = false
          // Vào lại là tự chơi tiếp, không cần phiếu (BR-CN13-04).
          p.bot = false
          this.state.stateVersion++
        }
      } else if (!p.absent && !this.absentTimers.has(seat)) {
        const timer = this.clock.setTimeout(() => {
          this.runTimer(`timer:absent:${seat}:${crypto.randomUUID()}`, () => this.markAbsent(seat, timer))
        }, GameRoom.absentMs)
        this.absentTimers.set(seat, timer)
      }
    }
    this.refreshPause()
  }

  /** Hết giờ chờ một ghế; hẹn giờ cũ đã bị huỷ hay thay thì bỏ qua (AC-08). */
  private markAbsent(seat: string, timer: Delayed) {
    if (this.absentTimers.get(seat) !== timer) return
    this.absentTimers.delete(seat)
    const p = this.state.players.get(seat)
    if (this.state.phase !== 'playing' || !p || p.connected || p.bankrupt) return
    p.absent = true
    this.state.stateVersion++
    this.refreshPause()
  }

  private refreshPause() {
    // Ghế có bot đánh thay thì ván không phải chờ (CN-13).
    const absent = [...this.state.order].filter((id) => {
      const p = this.state.players.get(id)
      return p?.absent && !p.bot
    })
    this.setPause(pauseAfter(this.state.pause.reason as PauseReason, absent))
  }

  /** Đổi lý do tạm dừng; chỉ dừng hay chạy lại đồng hồ khi chuyển giữa đang chạy và tạm dừng. */
  private setPause(next: PauseReason) {
    const pause = this.state.pause
    const before = pause.reason
    if (next === before) return
    pause.reason = next
    this.state.stateVersion++
    if (!before) {
      const now = Date.now()
      const { auction, trade } = this.state
      pause.auctionLeft = auction.id ? Math.max(auction.deadline - now, 0) : 0
      pause.tradeLeft = trade.id ? Math.max(trade.deadline - now, 0) : 0
      this.stopClocks()
    } else if (!next) this.startClocks()
  }

  private stopClocks() {
    this.auctionTimer?.clear()
    this.auctionTimer = undefined
    this.tradeTimer?.clear()
    this.tradeTimer = undefined
  }

  /** Chạy lại đồng hồ với thời gian còn lại lúc dừng (AC-10). */
  private startClocks() {
    const { auction, trade, pause } = this.state
    if (auction.id) {
      const ms = Math.max(pause.auctionLeft, MIN_RESUME_MS)
      auction.deadline = Date.now() + ms
      this.armAuctionTimer(auction.id, ms)
      this.closeAuctionIfDone()
    }
    if (trade.id) {
      const ms = Math.max(pause.tradeLeft, MIN_RESUME_MS)
      trade.deadline = Date.now() + ms
      this.armTradeTimer(trade.id, ms)
    }
    pause.auctionLeft = 0
    pause.tradeLeft = 0
  }

  /** Người còn trong ván mới được mở phiếu, bỏ phiếu, chơi tiếp, bỏ cuộc (AC-19). */
  private checkMember(client: Client): Result | null {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    if (player.bankrupt) return { ok: false, reason: 'bankrupt' }
    return null
  }

  private requestPause(client: Client): Result {
    const denied = this.checkMember(client)
    if (denied) return denied
    if (this.state.pause.reason === 'saved') return { ok: false, reason: 'already-paused' }
    return this.openVote('pause', this.seatOf(client), '')
  }

  private requestRemove(client: Client, cmd: SeatCommand): Result {
    const denied = this.checkMember(client)
    if (denied) return denied
    const target = this.state.players.get(cmd.seat)
    if (!target) return { ok: false, reason: 'no-seat' }
    const allowed = canRemove(target)
    if (!allowed.ok) return allowed
    return this.openVote('remove', this.seatOf(client), cmd.seat)
  }

  /** Đề nghị cho bot đánh thay người vắng quá hạn (BR-CN13-01). */
  private requestBot(client: Client, cmd: SeatCommand): Result {
    const denied = this.checkMember(client)
    if (denied) return denied
    const target = this.state.players.get(cmd.seat)
    if (!target) return { ok: false, reason: 'no-seat' }
    const allowed = canUseBot(target)
    if (!allowed.ok) return allowed
    return this.openVote('bot', this.seatOf(client), cmd.seat)
  }

  /** Người mở phiếu là đồng ý; chỉ có một mình thì phiếu đủ ngay (BR-CN12-02). */
  private openVote(kind: 'pause' | 'remove' | 'bot', by: string, target: string): Result {
    const v = this.state.vote
    if (v.id) return { ok: false, reason: 'vote-pending' }
    v.id = crypto.randomUUID()
    v.kind = kind
    v.by = by
    v.target = target
    v.agreed.clear()
    v.agreed.push(by)
    this.state.stateVersion++
    this.settleVote()
    return { ok: true }
  }

  private answerVote(client: Client, cmd: AnswerVoteCommand): Result {
    const denied = this.checkMember(client)
    if (denied) return denied
    const v = this.state.vote
    if (!v.id || v.id !== cmd.voteId) return { ok: false, reason: 'no-vote' }
    const seat = this.seatOf(client)
    if (!cmd.agree) this.closeVote()
    else if (!v.agreed.includes(seat)) v.agreed.push(seat)
    this.state.stateVersion++
    this.settleVote()
    return { ok: true }
  }

  private closeVote() {
    const v = this.state.vote
    v.id = ''
    v.kind = ''
    v.by = ''
    v.target = ''
    v.agreed.clear()
  }

  /** Tính lại phiếu đang mở trên người chưa phá sản, đang kết nối; đủ thì làm việc được đề nghị (Q-11). */
  private settleVote() {
    const { id, kind, target } = this.state.vote
    if (!id) return
    const voters = [...this.state.order].filter((s) => s !== target && this.state.players.get(s)?.connected)
    // Người bị đề nghị vừa vào lại hay đã rời ván thì phiếu không còn ý nghĩa (AC-16).
    const gone = kind !== 'pause' && !this.state.players.get(target)?.absent
    const result = gone ? 'cancelled' : voteResult([...this.state.vote.agreed], voters)
    if (result === 'open') return
    this.closeVote()
    this.state.stateVersion++
    if (result !== 'passed') return
    if (kind === 'pause') this.setPause('saved')
    else if (kind === 'bot') this.startBot(target)
    else this.leaveGame(target, 'removed')
  }

  /** Ván đã lưu và tạm dừng: đủ mặt thì một người bấm là chạy tiếp (AC-12). */
  private resume(client: Client): Result {
    const denied = this.checkMember(client)
    if (denied) return denied
    if (this.state.pause.reason !== 'saved') return { ok: false, reason: 'not-paused' }
    const missing = [...this.state.order].some((s) => {
      const p = this.state.players.get(s)
      return !p?.connected && !p?.bot
    })
    if (missing) return { ok: false, reason: 'seat-absent' }
    this.setPause('')
    return { ok: true }
  }

  private surrender(client: Client): Result {
    const denied = this.checkMember(client)
    if (denied) return denied
    this.leaveGame(this.seatOf(client), 'surrender')
    this.state.stateVersion++
    return { ok: true }
  }

  /**
   * Một người rời ván giữa chừng, có thể không phải lượt họ (BR-CN12-04): xử lý như phá sản với ngân hàng,
   * riêng đang nợ một người chơi thì tài sản về chủ nợ đó.
   */
  private leaveGame(seat: string, reason: 'surrender' | 'removed') {
    const { trade, debt, auction } = this.state
    if (trade.id && (trade.from === seat || trade.to === seat)) this.closeTrade('invalid')
    // Người khác đang nợ người rời ván: khoản đó thành nợ ngân hàng.
    if (debt.creditor === seat) debt.creditor = ''
    const creditor = debt.debtor === seat ? debt.creditor : ''
    const hadTurn = this.state.turn === seat
    this.declareBankrupt(seat, creditor, reason)
    this.state.players.get(seat)!.absent = false
    this.absentTimers.get(seat)?.clear()
    this.absentTimers.delete(seat)
    if (auction.id) {
      if (this.state.phase === 'ended') this.clearAuction()
      else {
        for (const list of [auction.bidders, auction.submitted, auction.priority]) {
          const rest = [...list].filter((id) => id !== seat)
          list.clear()
          list.push(...rest)
        }
        this.bids.delete(seat)
        if (hadTurn) {
          // Đấu cho xong lô đang đấu rồi người kế tung, như đầu lượt của họ (AC-18).
          this.state.turnStep = 'auction' satisfies TurnStep
          this.rollAgainAfterDecision = true
        }
        this.closeAuctionIfDone()
      }
    }
    if (this.state.phase === 'playing') {
      this.refreshPause()
      this.settleVote()
    }
  }

  // ---------- Bot thay tạm (CN-13) ----------

  private startBot(seat: string) {
    const { trade } = this.state
    if (trade.id && (trade.from === seat || trade.to === seat)) this.closeTrade('cancelled')
    this.state.players.get(seat)!.bot = true
    this.state.stateVersion++
    this.refreshPause()
  }

  /** Việc bot phải làm lúc này; không ai đang xem thì bot chờ (AC-11). */
  private nextBotMove(): { seat: string; move: BotMove } | null {
    const { phase, pause, order, players, turn, turnStep, auction, debt } = this.state
    if (phase !== 'playing' || pause.reason || ![...order].some((id) => players.get(id)?.connected)) return null
    for (const seat of order) {
      const p = players.get(seat)
      if (!p?.bot) continue
      const move = botMove({
        seat,
        turn,
        step: turnStep as TurnStep,
        bidding: auction.bidders.includes(seat) && !this.bids.has(seat),
        shortfall: debt.debtor === seat ? debt.amount - p.credits : 0,
        holdings: this.holdings(),
      })
      if (move) return { seat, move }
    }
    return null
  }

  /** Lúc tung gần nhất, để bot chờ các máy xóc xong. */
  private rolledAt = 0

  /** Gọi sau mỗi lần ván đổi hay có người vào ra: tính lại nhịp cho việc kế tiếp của bot. */
  private armBot() {
    this.botTimer?.clear()
    this.botTimer = undefined
    if (!this.nextBotMove()) return
    this.botTimer = this.clock.setTimeout(
      () => this.runTimer(`timer:bot:${crypto.randomUUID()}`, () => this.playBot()),
      GameRoom.botMs + Math.max(0, this.rolledAt + GameRoom.botAfterRollMs - Date.now()),
    )
  }

  /** Chạy một việc qua đúng hàm xử lý lệnh của người chơi. Xét lại từ đầu: người vắng có thể vừa vào lại. */
  private playBot() {
    const next = this.nextBotMove()
    if (!next) return
    const { seat, move } = next
    const actor: Actor = { sessionId: seat }
    const base = { gameId: this.roomId, commandId: '', stateVersion: this.state.stateVersion }
    const run = (): Result => {
      switch (move.type) {
        case 'roll':
          return this.roll(actor, { ...base, type: 'roll' })
        case 'decline':
          return this.decline(actor, { ...base, type: 'decline' })
        case 'endTurn':
          return this.endTurn(actor, { ...base, type: 'endTurn' })
        case 'passBid':
          return this.submitBid(actor, { ...base, type: 'passBid', auctionId: this.state.auction.id })
        case 'mortgage':
          return this.mortgage(actor, { ...base, type: 'mortgage', tile: move.tile })
        case 'sellBuilding':
          return this.sellBuilding(actor, { ...base, type: 'sellBuilding', tile: move.tile })
      }
    }
    const result = run()
    if (!result.ok) console.error(`Bot không làm được ${move.type} ở phòng ${this.roomId}: ${result.reason}`)
  }

  /** Mọi người còn trong đấu giá đã gửi giá thì chốt ngay; đang tạm dừng thì chờ chạy lại. */
  private closeAuctionIfDone() {
    const a = this.state.auction
    if (a.id && !this.state.pause.reason && [...a.bidders].every((id) => this.bids.has(id))) this.closeAuction(a.id)
  }

  private clearAuction() {
    const a = this.state.auction
    this.auctionTimer?.clear()
    this.auctionTimer = undefined
    a.id = ''
    a.bidders.clear()
    a.submitted.clear()
    this.bids.clear()
  }

  // ---------- Chung ----------

  private setLastRoll(dice: Dice) {
    this.rolledAt = Date.now()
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

  /**
   * Chốt ghế trong hàng đợi (BR-CN11-02): ghế cũ của tài khoản thì chuyển sang kết nối mới
   * (huỷ lượt giữ 90 giây nếu có), chưa có thì tạo ghế mới. Bị từ chối thì ném lỗi cho trang.
   */
  async onJoin(client: Client, options?: Partial<JoinOptions>) {
    let refused: unknown
    await this.enqueue(async () => {
      const uid = (client.auth as { uid: string }).uid
      const d = this.decide(uid)
      if (d.kind === 'reject') {
        refused = new ServerError(JOIN_ERROR_CODES[d.reason], d.reason)
        return
      }
      this.lastActivity = Date.now()
      if (d.kind === 'seat') {
        await this.applyChange(`join:${client.sessionId}`, () => this.takeSeat(client, d.seat))
        return
      }
      this.seats.set(client.sessionId, client.sessionId)
      this.accounts.set(client.sessionId, uid)
      const taken = [...this.state.players.values()].map((p) => p.character)
      this.state.players.set(
        client.sessionId,
        newPlayer({ name: options?.name?.slice(0, 24) || 'Ẩn danh', character: firstFree(taken) ?? '', connected: true }),
      )
      this.state.stateVersion++
      client.send(SEAT, { seat: client.sessionId } satisfies SeatMessage)
      this.broadcastPatch()
    })
    if (refused) throw refused
  }

  /** Giao ghế cũ cho kết nối mới của đúng tài khoản; kết nối cũ bị bỏ hay ngắt (BR-CN12-05). */
  private takeSeat(client: Client, seat: string) {
    const old = this.clients.filter((c) => this.seats.get(c.sessionId) === seat)
    for (const [session, s] of this.seats) if (s === seat) this.seats.delete(session)
    const hold = this.holds.get(seat)
    this.holds.delete(seat)
    hold?.reject(new Error('seat-reclaimed'))
    this.seats.set(client.sessionId, seat)
    this.connectionBack(seat)
    client.send(SEAT, { seat } satisfies SeatMessage)
    // Bỏ khỏi `seats` trước rồi mới ngắt: `onDrop` của tab cũ không được đụng tới ghế nữa (AC-20).
    for (const c of old) c.leave(SEAT_MOVED_CODE)
  }

  onDrop(client: Client) {
    // Ghế đã sang kết nối khác (CN-12): kết nối cũ rớt thì thôi, không giữ chỗ.
    const seat = this.seats.get(client.sessionId)
    if (seat === undefined) return
    const hold = this.allowReconnection(client, RECONNECT_SECONDS)
    this.holds.set(seat, hold)
    void this.enqueue(async () => {
      if (this.seats.get(client.sessionId) !== seat) return
      await this.applyChange(`drop:${client.sessionId}`, () => this.connectionLost(seat))
    })
  }

  onReconnect(client: Client) {
    void this.enqueue(async () => {
      const seat = this.seats.get(client.sessionId)
      if (seat === undefined) return
      this.holds.delete(seat)
      // Tải lại trang khi ghế còn giữ: trang mới cần biết lại mã ghế (CN-10).
      client.send(SEAT, { seat } satisfies SeatMessage)
      await this.applyChange(`back:${client.sessionId}`, () => this.connectionBack(seat))
    })
  }

  onLeave(client: Client) {
    return this.enqueue(async () => {
      // Ghế đã sang kết nối mới của cùng tài khoản thì kết nối cũ rời không đổi gì (CN-11).
      const seat = this.seats.get(client.sessionId)
      if (seat === undefined) return
      this.seats.delete(client.sessionId)
      if (this.holds.get(seat)) this.holds.delete(seat)
      if (this.state.phase === 'lobby') {
        // Người chưa sẵn sàng rời đi thì những người còn lại có thể bắt đầu (CN-20, AC-10).
        this.removeSeat(seat)
        this.tryStart()
        this.state.stateVersion++
      } else if (this.state.phase === 'order') {
        // Đang chọn thứ tự: bỏ ghế để ván không treo, rồi kiểm lại điều kiện chốt.
        this.removeSeat(seat)
        if (this.state.players.size < MIN_PLAYERS) this.backToLobby()
        else this.settleOrder()
        this.state.stateVersion++
      } else {
        // Đang chơi: không tự phá sản khi đóng tab (BR-06); quá 90 giây thì ván tạm dừng chờ (CN-12).
        // Đang đấu giá thì người này hết giờ sẽ tính là bỏ qua (BR-CN03-04).
        return this.applyChange(`leave:${client.sessionId}`, () => this.connectionLost(seat))
      }
      this.broadcastPatch()
    })
  }
}
