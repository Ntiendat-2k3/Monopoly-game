import { Room, ServerError, type AuthContext, type Client, type Delayed, type Deferred, matchMaker } from 'colyseus'
import { AuthError, createVerifier, type Verifier } from './auth'
import { decideJoin, type JoinDecision } from './seats'
import { ArraySchema, MapSchema } from '@colyseus/schema'
import { cleanName, newPlayer, resetToLobby } from './lobby'
import { LoanState, newGameState, type PlayerState, type AfterDebt, type GameState } from './state'
import { trackEconomy, type EconomyLog } from './economy'
import { applySnapshot, encodeSave, type SaveData } from './save'
import { addLog } from './log'
import { newRoomCode } from './roomCode'
import { secureRandom } from './random'
import { MemoryStore, type GameStore } from './store'
import {
  ANGRY_ROUND,
  BOARD,
  canRide,
  mawAt,
  pushedBack,
  riftOf,
  riftTargets,
  sinkHits,
  sinksAt,
  stepsTo,
  treasureAt,
  whirlTo,
  BLESS_GIFT,
  EGG_CRACKS,
  HATCHLING_FOOD,
  ISLE_MS,
  LOCK_ROUNDS,
  LOTUS_COUNT,
  NO_THIEF,
  STATIONS,
  STEER_MAX,
  STEER_MIN,
  WIND_STEPS,
  blessed,
  canMirror,
  cometLot,
  eatsAt,
  isleChooser,
  lockChoices,
  lotusAt,
  nextSide,
  onLotus,
  peachLot,
  floodAt,
  isFlooded,
  pieceTiles,
  perchAt,
  ringRoll,
  ringWalk,
  skyOf,
  skyRent,
  thunderLot,
  treatOf,
  LANTERN_GIFT,
  LANTERN_ROUND,
  LION_FROM,
  LION_GIFT,
  LUCKY_GIFT,
  NEW_YEAR_GIFT,
  NEW_YEAR_ROUND,
  OFFERING,
  gives,
  lionLot,
  luckyOne,
  randomIsle,
  type Isle,
  type RingRoll,
  type SkyPower,
  CARDS,
  CARD_CHOICES,
  FESTIVAL_TILE,
  HOTEL_LEVEL,
  MAX_BUILD_PER_VISIT,
  buildCostOf,
  canPickFestival,
  canTakeOver,
  cardAmount,
  cardLot,
  cardMove,
  checkSales,
  festivalAfter,
  festivalChoices,
  levelOf,
  newDecks,
  MIN_PLAYERS,
  canStart,
  hostOf,
  canRemove,
  canUseBot,
  botMove,
  type BotMove,
  pauseAfter,
  voteResult,
  type PauseReason,
  checkPick,
  firstFree,
  holdsFirmly,
  checkBuild,
  isPass,
  payToLeave,
  checkGift,
  pickCard,
  pointCard,
  refuseFine,
  rollWhileLost,
  returnCard,
  usePass,
  bankrupt,
  houseSaleValue,
  landSaleValue,
  liquidationValue,
  settleCharge,
  SIGNAL_LOST_TILE,
  TRANSFER_TILE,
  winnerOf,
  applyTrade,
  checkTrade,
  tradeNet,
  TRADE_COUNTERS,
  TRADE_TIMEOUT_MS,
  EXTRA_ROUNDS,
  OWED_RENT_TERM,
  checkLoan,
  dueLoan,
  freeHoldings,
  loanTotal,
  loansAfterExit,
  pledgedTiles,
  type Loan,
  type LoanTerms,
  type TradeOffer,
  type Holdings,
  type Decks,
  SIGNAL_FEE,
  SALARY,
  priceOf,
  purchase,
  rentOf,
  resolveOrder,
  advance,
  takeRoll,
  rentFactor,
  startCredits,
  DRIFTS,
  driftAmount,
  takePass,
  TRIBUTE_MS,
  canHaunt,
  catchThief,
  ghostAt,
  scare,
  type Ghost,
  driftAt,
  kindCard,
  openDrift,
  passes,
  poorestAt,
  settleTribute,
  sprayAt,
  stormHits,
  stormLots,
  stormWarning,
  thiefMove,
  tributeChoices,
  tributeSeats,
  tributeShare,
  startsNewRound,
  turnOrder,
  thinkingMs,
  IDLE_TURN_MS,
  TURN_MS,
  type Dice,
  type RiftPower,
} from '@benden/rules'
import {
  COMMAND_RESULT,
  SEAT,
  JOIN_ERROR_CODES,
  SEAT_MOVED_CODE,
  SAID,
  SAY_LINES,
  type ArrestReason,
  type JoinOptions,
  type SaidMessage,
  type SeatMessage,
  type Command,
  type CommandResult,
  type GamePhase,
  type LoanTermsCommand,
  type LogReason,
  type TradeSnapshot,
  type TurnStep,
} from '@benden/protocol'

/** Thời gian giữ ghế khi rớt mạng (mục 2 thiết kế: 90 giây). */
const RECONNECT_SECONDS = 90
/** Số mã lệnh đã xử lý được nhớ để trả lại kết quả cũ khi gửi lặp. */
const COMMAND_MEMORY = 500
/** Đồng hồ giao dịch chạy lại sau khi tạm dừng còn ít nhất chừng này (CN-12, AC-10). */
const MIN_RESUME_MS = 5000
/** Ghi lỗi thì ván quay về bản cũ; chừng này sau xét lại ai đang vắng (CN-12). */
const RECONCILE_MS = 5000
/** Bot làm mỗi việc cách nhau chừng này, để mọi người kịp xem (CN-13). */
const BOT_MS = 2000
/** Hai câu trêu của một người cách nhau ít nhất chừng này (BR-CN28-05). */
const SAY_GAP_MS = 1500
/** Vừa tung thì bot chờ thêm cho các máy xóc xong và quân đi tới nơi (CN-19/AC-06). */
const BOT_AFTER_ROLL_MS = 4500
/** Chuyện bất ngờ có cảnh diễn trên bàn (CN-38); trộm chạy mà không móc được ai thì thôi. */
const STAGED: ReadonlySet<LogReason> = new Set(['spray', 'rob', 'catch', 'storm-warn', 'storm', 'drift-in', 'drift', 'kin', 'tribute', 'snatch', 'anger', 'sink', 'wave', 'flood', 'ebb', 'scare', 'lift', 'hatch', 'feed', 'perch', 'wind', 'bell', 'thunder', 'comet', 'eclipse', 'tet', 'lanterns', 'new-year', 'lion', 'lucky'])
/** Rồng lặn, chui lên giữa hồ rồi về chỗ lâu hơn các chuyện khác chừng này: bot tung sớm thì cảnh bị cắt ngang (CN-37/AC-16). */
const DRAGON_EXTRA_MS = 4500
/** Tới lúc góp cống thì các máy còn diễn rồng chui lên giữa hồ; vòng có phun nước thì diễn cả màn đó trước (BR-CN38-11). */
const RISE_MS = 4000
/** Rồng dìm đảo tới lúc tám ô mới mọc xong: bot và đồng hồ của người mở vòng chờ thêm (CN-39). */
const SINK_MS = 19_000
const SPRAY_FIRST_MS = 2500
/** Rồng kéo đảo lên trời, và cảnh trứng nở: người mở vòng được thêm chừng này để xem (CN-41). */
const LIFT_MS = 34_000
const HATCH_MS = 13_000
/** Xếp lại bàn thành chữ U, và pháo hoa giao thừa: người mở vòng được thêm chừng này (CN-42). */
const TET_MS = 10_000
const NEW_YEAR_MS = 8000
/** Lệnh vẫn nhận khi ván tạm dừng (BR-CN12-03). */
const PAUSE_COMMANDS: ReadonlySet<Command['type']> = new Set(['requestPause', 'requestRemove', 'requestBot', 'answerVote', 'resume', 'surrender'])

/** Lệnh chỉ mang các trường của CommandBase. */
/** Lệnh nhắm vào một ghế vắng: cho rời ván (CN-12), cho bot đánh thay (CN-13). */
type SeatCommand = Extract<Command, { type: 'requestRemove' | 'requestBot' }>
type AnswerVoteCommand = Extract<Command, { type: 'answerVote' }>
type PickCharacterCommand = Extract<Command, { type: 'pickCharacter' }>
type SetReadyCommand = Extract<Command, { type: 'setReady' }>
type BuyCommand = Extract<Command, { type: 'buy' }>
type BuildCommand = Extract<Command, { type: 'build' }>
type UseCardCommand = Extract<Command, { type: 'useCard' }>
type PickCardCommand = Extract<Command, { type: 'pickCard' }>
type PointAtCommand = Extract<Command, { type: 'pointAt' }>
type RideToCommand = Extract<Command, { type: 'rideTo' }>
type PickIsleCommand = Extract<Command, { type: 'pickIsle' }>
type PickTileCommand = Extract<Command, { type: 'pickTile' }>
type SteerCommand = Extract<Command, { type: 'steer' }>
type ClimbCommand = Extract<Command, { type: 'climb' }>
type HauntCommand = Extract<Command, { type: 'haunt' }>
type GiveGiftCommand = Extract<Command, { type: 'giveGift' }>
type OfferTributeCommand = Extract<Command, { type: 'offerTribute' }>
type PickFestivalCommand = Extract<Command, { type: 'pickFestival' }>
type PayDebtCommand = Extract<Command, { type: 'payDebt' }>
type ProposeTradeCommand = Extract<Command, { type: 'proposeTrade' }>
type CounterTradeCommand = Extract<Command, { type: 'counterTrade' }>
type AskLoanCommand = Extract<Command, { type: 'askLoan' }>
type CounterLoanCommand = Extract<Command, { type: 'counterLoan' }>
type LoanIdCommand = Extract<Command, { type: 'repayLoan' | 'askExtend' }>
type TradeIdCommand = Extract<Command, { type: 'acceptTrade' | 'declineTrade' | 'cancelTrade' }>
type Result = Omit<CommandResult, 'commandId'>
/** Người gửi lệnh: một kết nối, hoặc bot với mã ghế thay mã phiên (CN-13). */
type Actor = Pick<Client, 'sessionId'>
/** Khoản bắt buộc trả, thiếu thì thành nợ (CN-08). */
type DebtReason = Extract<LogReason, 'rent' | 'card' | 'fee' | 'signal' | 'repay'>

/** Không có dấu hai chấm: mã của máy chủ (`timer:…`, `join:…`) có, nên không ai gửi trước được để chặn hẹn giờ của ván (CN-21/AC-15). */
const COMMAND_ID = /^[\w-]{1,64}$/

function hasBase(x: unknown, type: Command['type']): x is Command {
  const c = x as Partial<Command> | null
  return (
    !!c &&
    c.type === type &&
    typeof c.commandId === 'string' &&
    COMMAND_ID.test(c.commandId) &&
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

function isUseCard(x: unknown): x is UseCardCommand {
  const id = (x as Partial<UseCardCommand>).cardId
  return hasBase(x, 'useCard') && typeof id === 'string' && id.length > 0 && id.length <= 32
}

function isTile(x: unknown): x is number {
  return Number.isInteger(x) && (x as number) >= 0 && (x as number) < BOARD.length
}

function isBuy(x: unknown): x is BuyCommand {
  const { build } = x as Partial<BuyCommand>
  return hasBase(x, 'buy') && (build === 0 || build === 1)
}

function isBuild(x: unknown): x is BuildCommand {
  const c = x as Partial<BuildCommand>
  return hasBase(x, 'build') && isTile(c.tile) && Number.isInteger(c.levels) && c.levels! >= 1 && c.levels! <= MAX_BUILD_PER_VISIT
}

function isPickFestival(x: unknown): x is PickFestivalCommand {
  return hasBase(x, 'pickFestival') && isTile((x as Partial<PickFestivalCommand>).tile)
}

function isPickCard(x: unknown): x is PickCardCommand {
  const { index } = x as Partial<PickCardCommand>
  return hasBase(x, 'pickCard') && Number.isInteger(index) && index! >= 0 && index! < CARD_CHOICES
}

function isPointAt(x: unknown): x is PointAtCommand {
  return hasBase(x, 'pointAt') && isSeat((x as Partial<PointAtCommand>).to)
}

function isGiveGift(x: unknown): x is GiveGiftCommand {
  const c = x as Partial<GiveGiftCommand>
  return hasBase(x, 'giveGift') && isSeat(c.to) && Number.isInteger(c.amount) && Number.isInteger(c.line)
}

function isRideTo(x: unknown): x is RideToCommand {
  return hasBase(x, 'rideTo') && Number.isInteger((x as Partial<RideToCommand>).tile)
}

function isPickIsle(x: unknown): x is PickIsleCommand {
  const { isle } = x as Partial<PickIsleCommand>
  return hasBase(x, 'pickIsle') && (isle === 'broken' || isle === 'sky' || isle === 'tet')
}

function isPickTile(x: unknown): x is PickTileCommand {
  return hasBase(x, 'pickTile') && isTile((x as Partial<PickTileCommand>).tile)
}

function isSteer(x: unknown): x is SteerCommand {
  const { steps } = x as Partial<SteerCommand>
  return hasBase(x, 'steer') && Number.isInteger(steps) && steps! >= STEER_MIN && steps! <= STEER_MAX
}

function isClimb(x: unknown): x is ClimbCommand {
  return hasBase(x, 'climb') && typeof (x as Partial<ClimbCommand>).up === 'boolean'
}

function isHaunt(x: unknown): x is HauntCommand {
  return hasBase(x, 'haunt') && isTile((x as Partial<HauntCommand>).tile)
}

function isOfferTribute(x: unknown): x is OfferTributeCommand {
  return hasBase(x, 'offerTribute') && Number.isInteger((x as Partial<OfferTributeCommand>).amount)
}

function isPayDebt(x: unknown): x is PayDebtCommand {
  const { sales } = x as Partial<PayDebtCommand>
  return (
    hasBase(x, 'payDebt') &&
    Array.isArray(sales) &&
    sales.length <= BOARD.length &&
    sales.every(
      (s) => !!s && isTile(s.tile) && Number.isInteger(s.levels) && s.levels >= 0 && s.levels <= HOTEL_LEVEL && typeof s.land === 'boolean',
    )
  )
}

function isTradeSide(x: unknown): boolean {
  const s = x as { tiles?: unknown; credits?: unknown; cards?: unknown; prices?: unknown } | null
  return (
    !!s &&
    Array.isArray(s.tiles) &&
    s.tiles.length <= BOARD.length &&
    s.tiles.every(isTile) &&
    Number.isInteger(s.credits) &&
    (s.credits as number) >= 0 &&
    (s.credits as number) <= 1_000_000 &&
    Array.isArray(s.cards) &&
    s.cards.length <= 8 &&
    s.cards.every((c) => typeof c === 'string' && c.length > 0 && c.length <= 32) &&
    // Trang mở từ trước CN-34 không gửi giá từng ô.
    (s.prices === undefined ||
      (Array.isArray(s.prices) && s.prices.length <= BOARD.length && s.prices.every((p) => Number.isInteger(p) && p >= 0 && p <= 1_000_000)))
  )
}

function isProposeTrade(x: unknown): x is ProposeTradeCommand {
  const c = x as Partial<ProposeTradeCommand>
  return hasBase(x, 'proposeTrade') && typeof c.to === 'string' && c.to.length <= 64 && isTradeSide(c.give) && isTradeSide(c.get)
}

function isCounterTrade(x: unknown): x is CounterTradeCommand {
  const c = x as Partial<CounterTradeCommand>
  return hasBase(x, 'counterTrade') && typeof c.tradeId === 'string' && c.tradeId.length > 0 && c.tradeId.length <= 64 && isTradeSide(c.give) && isTradeSide(c.get)
}

function isTradeId(x: unknown, type: TradeIdCommand['type']): x is TradeIdCommand {
  const id = (x as Partial<TradeIdCommand>).tradeId
  return hasBase(x, type) && typeof id === 'string' && id.length > 0 && id.length <= 64
}

function isAcceptTrade(x: unknown): x is TradeIdCommand {
  const { how } = x as { how?: unknown }
  return isTradeId(x, 'acceptTrade') && (how === undefined || how === 'half' || how === 'owe')
}

function isLoanTerms(x: unknown): boolean {
  const { amount, rate, term, tile } = x as Partial<LoanTermsCommand>
  const whole = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 1_000_000
  return whole(amount) && whole(rate) && whole(term) && (tile === -1 || isTile(tile))
}

function isAskLoan(x: unknown): x is AskLoanCommand {
  const { to } = x as Partial<AskLoanCommand>
  return hasBase(x, 'askLoan') && typeof to === 'string' && to.length <= 64 && isLoanTerms(x)
}

function isCounterLoan(x: unknown): x is CounterLoanCommand {
  const id = (x as Partial<CounterLoanCommand>).tradeId
  return hasBase(x, 'counterLoan') && typeof id === 'string' && id.length > 0 && id.length <= 64 && isLoanTerms(x)
}

function isLoanId(x: unknown, type: LoanIdCommand['type']): x is LoanIdCommand {
  const id = (x as Partial<LoanIdCommand>).loanId
  return hasBase(x, type) && typeof id === 'string' && id.length > 0 && id.length <= 64
}

function isSeat(x: unknown): x is string {
  return typeof x === 'string' && x.length > 0 && x.length <= 64
}

function isSeatCommand(x: unknown, type: SeatCommand['type']): x is SeatCommand {
  return hasBase(x, type) && isSeat((x as Partial<SeatCommand>).seat)
}

function isAnswerVote(x: unknown): x is AnswerVoteCommand {
  const c = x as Partial<AnswerVoteCommand>
  return hasBase(x, 'answerVote') && typeof c.voteId === 'string' && c.voteId.length <= 64 && typeof c.agree === 'boolean'
}

function rollDie(): number {
  return 1 + Math.floor(GameRoom.random() * 6)
}

/**
 * Phòng một ván: phòng chờ (CN-20), chọn người đi trước, chơi theo lượt (CN-02), mua, xây, mua lại, trả nợ.
 * Luật nằm trong @benden/rules; phòng tạo xúc xắc, giữ bộ thẻ, hẹn giờ và giữ state.
 */
export class GameRoom extends Room<{ state: GameState }> {
  /** Nhiều hơn số ghế: chuyển thiết bị thì hai kết nối cùng có mặt trong chốc lát (CN-12). Giới hạn 4 ghế ở `decideJoin`. */
  maxClients = 8
  /** Người bấm nhanh nhất cũng không tới; máy gửi dồn dập thì bị ngắt (CN-21/AC-17). */
  maxMessagesPerSecond = 20
  /** Nguồn ngẫu nhiên của xúc xắc và bộ bài: không đoán trước được từ các lần tung đã thấy (CN-21/AC-17). */
  static random: () => number = secureRandom
  state = newGameState()

  /** Kết quả của các lệnh đã xử lý, theo mã lệnh (BR-02). */
  private handled = new Map<string, CommandResult>()
  /** Quyết định ở ô xong (mua, xây, mua lại, mở hội chợ, trả nợ) thì tung tiếp hay chờ Kết thúc lượt. */
  private rollAgainAfterDecision = false
  /** Hai bộ thẻ; chỉ ở máy chủ, không vào state công khai (BR-07). Xáo lại khi vào ván. */
  private decks: Decks = newDecks(GameRoom.random)
  /** Phần góp cống đã chọn, giữ kín tới lúc lật (CN-38, BR-07). */
  private offers = new Map<string, number>()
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
  static botDragonMs = DRAGON_EXTRA_MS
  static sinkMs = SINK_MS
  static liftMs = LIFT_MS
  static hatchMs = HATCH_MS
  static tetMs = TET_MS
  static newYearMs = NEW_YEAR_MS
  /** Chủ phòng được chọn kiểu đảo trong bao lâu (BR-CN41-01). */
  static isleMs = ISLE_MS
  /** Mỗi việc được nghĩ bao lâu, mili giây (BR-CN28-01). */
  static turnMs = TURN_MS
  static idleTurnMs = IDLE_TURN_MS
  /** Đồng hồ của việc đang chờ: `key` rỗng là không tính giờ, `left` là phần còn lại khi đứng chờ giao dịch. */
  private turnClock: { key: string; timer?: Delayed; left?: number } = { key: '' }
  /** Lượt đang được đánh giùm vì hết giờ; các việc còn lại của lượt chạy theo nhịp bot. */
  private overdue = ''
  /** Số lần đã tung, và số lần phải tung chọn thứ tự lại, để mỗi việc mới có một đồng hồ mới. */
  private rolls = 0
  private orderRounds = 0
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
   * Xác minh tài khoản (BR-CN11-01) trước khi Colyseus tạo phòng hay giữ chỗ: để ở mức lớp, không thì người chưa
   * đăng nhập vẫn tạo được phòng và chiếm chỗ (CN-21/AC-14). Ghế xét trong `onJoin`. Gọi rời, không dùng `this`.
   */
  static async onAuth(token: string, options: Partial<JoinOptions> | undefined, _context: AuthContext) {
    try {
      return { uid: (await GameRoom.verifier.verify(token || undefined, options?.name)).uid }
    } catch (err) {
      if (err instanceof AuthError) throw new ServerError(JOIN_ERROR_CODES['auth-failed'], 'auth-failed')
      throw err
    }
  }

  private decide(uid: string): JoinDecision {
    return decideJoin({
      phase: this.state.phase as GamePhase,
      accounts: this.accounts,
      seatCount: this.state.players.size,
      uid,
    })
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
      decks: this.decks,
      offers: this.offers,
      afterDebt: this.afterDebt,
      rollAgainAfterDecision: this.rollAgainAfterDecision,
      mayClimb: this.mayClimb,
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
      this.armClock()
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
    this.armClock()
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
    this.state.players.forEach((p, id) => (p.connected = fresh ? false : (connected.get(id) ?? false)))
    this.decks = structuredClone(save.decks)
    this.offers = new Map(Object.entries(save.offers ?? {}))
    this.afterDebt = save.afterDebt
    this.rollAgainAfterDecision = save.rollAgainAfterDecision
    this.mayClimb = save.mayClimb ?? false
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
      this.armClock()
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
    startGame: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'startGame'), () => this.startGame(client)),
    newGame: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'newGame'), () => this.newGame(client)),
    orderRoll: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'orderRoll'), () => this.orderRoll(client)),
    roll: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'roll'), (cmd) => this.roll(client, cmd)),
    endTurn: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'endTurn'), (cmd) => this.endTurn(client, cmd)),
    buy: (client: Client, payload: unknown) =>
      this.handle(client, payload, isBuy(payload), (cmd) => this.buy(client, cmd as BuyCommand)),
    decline: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'decline'), (cmd) => this.decline(client, cmd)),
    useCard: (client: Client, payload: unknown) =>
      this.handle(client, payload, isUseCard(payload), (cmd) => this.useCard(client, cmd as UseCardCommand)),
    payJail: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'payJail'), (cmd) => this.payJail(client, cmd)),
    skipBuild: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'skipBuild'), (cmd) => this.skipBuild(client, cmd)),
    takeOver: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'takeOver'), (cmd) => this.takeOver(client, cmd)),
    declineTakeOver: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'declineTakeOver'), (cmd) => this.declineTakeOver(client, cmd)),
    pickFestival: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPickFestival(payload), (cmd) => this.pickFestival(client, cmd as PickFestivalCommand)),
    pickCard: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPickCard(payload), (cmd) => this.pickCard(client, cmd as PickCardCommand)),
    pointAt: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPointAt(payload), (cmd) => this.pointAt(client, cmd as PointAtCommand)),
    rideTo: (client: Client, payload: unknown) =>
      this.handle(client, payload, isRideTo(payload), (cmd) => this.rideTo(client, cmd as RideToCommand)),
    pickIsle: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPickIsle(payload), (cmd) => this.pickIsle(client, cmd as PickIsleCommand)),
    pickTile: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPickTile(payload), (cmd) => this.pickTile(client, cmd as PickTileCommand)),
    steer: (client: Client, payload: unknown) =>
      this.handle(client, payload, isSteer(payload), (cmd) => this.steer(client, cmd as SteerCommand)),
    climb: (client: Client, payload: unknown) =>
      this.handle(client, payload, isClimb(payload), (cmd) => this.climb(client, cmd as ClimbCommand)),
    offerTribute: (client: Client, payload: unknown) =>
      this.handle(client, payload, isOfferTribute(payload), (cmd) => this.offerTribute(client, cmd as OfferTributeCommand)),
    haunt: (client: Client, payload: unknown) =>
      this.handle(client, payload, isHaunt(payload), (cmd) => this.haunt(client, cmd as HauntCommand)),
    giveGift: (client: Client, payload: unknown) =>
      this.handle(client, payload, isGiveGift(payload), (cmd) => this.giveGift(client, cmd as GiveGiftCommand)),
    goJail: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'goJail'), (cmd) => this.goJail(client, cmd)),
    refuseJail: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'refuseJail'), (cmd) => this.refuseJail(client, cmd)),
    payDebt: (client: Client, payload: unknown) =>
      this.handle(client, payload, isPayDebt(payload), (cmd) => this.payDebt(client, cmd as PayDebtCommand)),
    proposeTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isProposeTrade(payload), (cmd) => this.proposeTrade(client, cmd as ProposeTradeCommand)),
    acceptTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isAcceptTrade(payload), (cmd) => this.answerTrade(client, cmd as TradeIdCommand, true)),
    declineTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isTradeId(payload, 'declineTrade'), (cmd) => this.answerTrade(client, cmd as TradeIdCommand, false)),
    askLoan: (client: Client, payload: unknown) =>
      this.handle(client, payload, isAskLoan(payload), (cmd) => this.askLoan(client, cmd as AskLoanCommand)),
    counterLoan: (client: Client, payload: unknown) =>
      this.handle(client, payload, isCounterLoan(payload), (cmd) => this.counterLoan(client, cmd as CounterLoanCommand)),
    repayLoan: (client: Client, payload: unknown) =>
      this.handle(client, payload, isLoanId(payload, 'repayLoan'), (cmd) => this.repayLoan(client, cmd as LoanIdCommand)),
    askExtend: (client: Client, payload: unknown) =>
      this.handle(client, payload, isLoanId(payload, 'askExtend'), (cmd) => this.askExtend(client, cmd as LoanIdCommand)),
    begRent: (client: Client, payload: unknown) =>
      this.handle(client, payload, hasBase(payload, 'begRent'), (cmd) => this.begRent(client, cmd)),
    counterTrade: (client: Client, payload: unknown) =>
      this.handle(client, payload, isCounterTrade(payload), (cmd) => this.counterTrade(client, cmd as CounterTradeCommand)),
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
    say: (client: Client, payload: unknown) => this.say(client, payload),
  }

  private saidAt = new Map<string, number>()

  /** Câu trêu nhau: chỉ phát cho cả phòng, không đụng tới ván nên không qua `handle`. */
  private say(client: Client, payload: unknown) {
    const line = hasBase(payload, 'say') ? (payload as { line?: unknown }).line : undefined
    if (!Number.isInteger(line) || (line as number) < 0 || (line as number) >= SAY_LINES) return
    const seat = this.seatOf(client)
    const now = Date.now()
    if (!this.state.players.has(seat) || now - (this.saidAt.get(seat) ?? 0) < SAY_GAP_MS) return
    this.saidAt.set(seat, now)
    this.broadcast(SAID, { seat, line: line as number } satisfies SaidMessage)
    void this.enqueue(() => {
      if (!this.wake(seat)) return
      this.armClock()
      this.broadcastPatch()
    })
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
      const woke = this.wake(this.seatOf(client))
      const before = this.state.stateVersion
      // Ván đã kết thúc: chỉ còn Chơi ván mới (BR-CN08-07, BR-CN20-04).
      const over = this.state.phase === 'ended' && cmd.type !== 'newGame'
      const paused = this.state.pause.reason !== '' && !PAUSE_COMMANDS.has(cmd.type)
      const outcome: Result = over ? { ok: false, reason: 'game-over' } : paused ? { ok: false, reason: 'paused' } : run(cmd)
      let result: CommandResult = { commandId: cmd.commandId, ...outcome }
      // Lệnh làm đổi ván: ghi rồi mới phát (BR-CN10-01). Lệnh bị từ chối không đổi ván, không ghi.
      if (this.state.stateVersion !== before) result = await this.commit(cmd.commandId, result)
      else if (woke) {
        this.armClock()
        this.broadcastPatch()
      }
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
    const others = [...this.state.players.entries()].filter(([id]) => id !== seat).map(([, p]) => p)
    const picked = checkPick({ character: cmd.character, taken: others.filter(holdsFirmly).map((p) => p.character), ready: player.ready })
    if (!picked.ok) return picked
    // Người kia mới được gán sẵn, chưa chọn: hai bên đổi nhân vật cho nhau.
    const holder = others.find((p) => p.character === cmd.character)
    if (holder) holder.character = player.character
    player.character = cmd.character
    player.picked = true
    this.state.stateVersion++
    return { ok: true }
  }

  private setReady(client: Client, cmd: SetReadyCommand): Result {
    if (this.state.phase !== 'lobby') return { ok: false, reason: 'wrong-phase' }
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    if (seat === this.host()) return { ok: false, reason: 'is-host' }
    player.ready = cmd.ready
    // Sẵn sàng tức là đã ưng nhân vật đang giữ.
    if (cmd.ready) player.picked = true
    this.state.stateVersion++
    return { ok: true }
  }

  private host() {
    return hostOf(this.state.players.keys())
  }

  /** Chủ phòng bấm Vào game: sang bước tung chọn người đi trước (BR-CN20-M2). */
  private startGame(client: Client): Result {
    if (this.state.phase !== 'lobby') return { ok: false, reason: 'wrong-phase' }
    const seat = this.seatOf(client)
    if (!this.state.players.has(seat)) return { ok: false, reason: 'no-seat' }
    if (seat !== this.host()) return { ok: false, reason: 'not-host' }
    if (!canStart([...this.state.players.values()])) return { ok: false, reason: 'not-ready' }
    this.state.phase = 'order' satisfies GamePhase
    this.state.stateVersion++
    return { ok: true }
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
    this.afterDebt = null
    this.rollAgainAfterDecision = false
    this.mayClimb = false
    this.offers.clear()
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

  private orderRoll(client: Actor): Result {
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
      this.orderRounds++
      this.overdue = ''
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
    this.decks = newDecks(GameRoom.random)
    this.newRound()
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
   * Bước chờ quyết định chặn mọi lệnh khác của lượt; bước `debt` chỉ cho trả nợ và giao dịch (`allowDebt`) (BR-05).
   */
  private pendingDecision(allowDebt = false): Result | null {
    switch (this.state.turnStep as TurnStep) {
      case 'buy':
      case 'build':
      case 'takeover':
        return { ok: false, reason: 'must-decide' }
      case 'festival':
        return { ok: false, reason: 'must-pick-festival' }
      case 'card':
        return { ok: false, reason: 'must-pick-card' }
      case 'point':
      case 'blow':
      case 'swap':
        return { ok: false, reason: 'must-point' }
      case 'comet':
        return { ok: false, reason: 'must-point' }
      case 'ride':
        return { ok: false, reason: 'must-ride' }
      case 'isle':
        return { ok: false, reason: 'must-wait-isle' }
      case 'steer':
        return { ok: false, reason: 'must-steer' }
      case 'lock':
      case 'ladder':
        return { ok: false, reason: 'must-pick-tile' }
      case 'climb':
        return { ok: false, reason: 'must-decide' }
      case 'tribute':
        return { ok: false, reason: 'must-offer' }
      case 'arrest':
        return { ok: false, reason: 'must-go-jail' }
      case 'debt':
        return allowDebt ? null : { ok: false, reason: 'in-debt' }
      default:
        return null
    }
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
    else if (player.ringFrom >= 0) this.walkRing(this.seatOf(client), player, ringRoll(this.ringOf(player), dice), dice[0] === dice[1])
    else {
      const r = takeRoll(player, dice, this.isle())
      // Bị bắt thì quân còn ở lại chỗ đó tới khi chịu đi theo cai ngục (BR-CN06-M1).
      if (!r.signalLost) player.position = r.position
      else if (r.reason === 'transfer') player.position = TRANSFER_TILE
      player.credits = r.credits
      player.doubles = r.doubles
      if (r.passedSalary) this.passStart(this.seatOf(client), true)
      if (r.signalLost) {
        // Đứng ô 30 hay đôi lần thứ ba: hết lượt, không xét ô (BR-CN06-02).
        this.arrest(r.reason ?? 'transfer')
      } else {
        this.rollAgainAfterDecision = r.rollAgain
        this.arrive(this.seatOf(client), dice[0] + dice[1])
        this.resolveLanding(this.seatOf(client), r.position)
      }
    }
    this.state.stateVersion++
    return { ok: true }
  }

  /**
   * Xử lý ô vừa đứng sau khi đi; lương đã cộng trước. Mở một bước quyết định, hoặc thu trả xong rồi `finishLanding`.
   */
  private resolveLanding(playerId: string, tile: number, fromRing = false): void {
    const player = this.state.players.get(playerId)!
    const owner = this.state.owners.get(String(tile))
    const rift = riftOf(tile)
    if (rift) return this.landRift(playerId, player, rift.power)
    const cloud = skyOf(tile)
    if (cloud) return this.landSky(playerId, player, cloud.power)
    if (this.isle() === 'sky') {
      // Đi tới bến thì được hỏi lên vòng sen; vừa từ trên đó xuống thì thôi (BR-CN41-05).
      this.mayClimb = !fromRing && STATIONS.includes(tile)
      if (owner === playerId && blessed(tile, this.state.sky)) {
        player.credits += BLESS_GIFT
        this.log('', playerId, BLESS_GIFT, 'bless', tile)
      }
    }
    const t = BOARD[tile]!
    if (priceOf(tile) !== null) {
      if (owner === undefined) this.state.turnStep = 'buy' satisfies TurnStep
      else if (owner !== playerId && this.rollAgainAfterDecision) {
        // Vừa ra đôi, còn được tung tiếp nên chưa hết lượt: khỏi trả thuê, cũng không hỏi mua lại (BR-CN04-L5).
        this.log(playerId, owner, 0, 'spared', tile)
        this.finishLanding()
      } else if (owner !== playerId) {
        if (this.collectRent(playerId, tile)) this.offerTakeOver(playerId, tile)
      } else if (t.kind === 'lot' && levelOf(this.holdings().levels, tile) < HOTEL_LEVEL && player.credits >= buildCostOf(tile)) {
        this.state.turnStep = 'build' satisfies TurnStep
      } else this.finishLanding()
      return
    }
    if (t.kind === 'event') this.state.turnStep = 'card' satisfies TurnStep
    else if (t.kind === 'fee') {
      if (this.chargeFee(playerId, t.amount)) this.finishLanding()
    } else if (tile === FESTIVAL_TILE && festivalChoices(playerId, this.holdings().owners).length > 0) {
      this.state.turnStep = 'festival' satisfies TurnStep
    } else this.finishLanding()
  }

  /** Vào một ô khe (CN-39). */
  private landRift(seat: string, player: PlayerState, power: RiftPower): void {
    const { round } = this.state
    switch (power) {
      case 'scale':
        player.scale = true
        this.log('', seat, 0, 'scale', player.position)
        break
      case 'whirl': {
        player.position = whirlTo(GameRoom.random)
        this.log(seat, '', 0, 'whirl', player.position)
        this.arrive(seat, 1)
        return this.resolveLanding(seat, player.position)
      }
      case 'treasure':
        player.credits += treasureAt(round)
        this.log('', seat, treasureAt(round), 'treasure', player.position)
        break
      case 'maw':
        if (!this.chargeFee(seat, mawAt(round))) return
        break
      case 'breath':
      case 'swap':
        // Người khác ở Đảo Mất Sóng hết thì thôi (BR-CN39-05).
        if (this.riftRivals(seat).length === 0) break
        this.state.turnStep = (power === 'breath' ? 'blow' : 'swap') satisfies TurnStep
        return
      case 'pearl':
        this.rollAgainAfterDecision = true
        this.log('', seat, 0, 'pearl', player.position)
        break
      case 'ride':
        this.state.turnStep = 'ride' satisfies TurnStep
        return
    }
    this.finishLanding()
  }

  private riftRivals(seat: string): string[] {
    return riftTargets(seat, this.state.order.map((id) => ({ id, signalLost: this.state.players.get(id)!.signalLost })))
  }

  /** Hơi Rồng thổi, Đổi Thuyền: không phải lượt của người kia nên họ đứng yên ở chỗ mới, không ai trả thuê (BR-CN39-04). */
  private moveRival(client: Actor, cmd: PointAtCommand, step: 'blow' | 'swap'): Result {
    const denied = this.checkStep(client, cmd, step, 'no-point')
    if (denied) return denied
    const seat = this.seatOf(client)
    if (!this.riftRivals(seat).includes(cmd.to)) return { ok: false, reason: 'bad-target' }
    const player = this.state.players.get(seat)!
    const other = this.state.players.get(cmd.to)!
    if (step === 'blow') other.position = pushedBack(other.position)
    else [player.position, other.position] = [other.position, player.position]
    this.log(seat, cmd.to, 0, step, step === 'blow' ? other.position : player.position)
    this.state.stateVersion++
    this.finishLanding()
    return { ok: true }
  }

  /** Cưỡi rồng tới ô đã chọn: bay về phía trước nên qua ô 00 vẫn có lương, tới nơi thì làm theo ô đó. */
  private rideTo(client: Actor, cmd: RideToCommand): Result {
    const denied = this.checkStep(client, cmd, 'ride', 'no-ride')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    if (!canRide(player.position, cmd.tile)) return { ok: false, reason: 'bad-target' }
    const move = advance(player.position, stepsTo(player.position, cmd.tile, this.isle()), this.isle())
    player.position = move.position
    this.log(seat, '', 0, 'ride', move.position)
    if (move.passedSalary) this.passStart(seat)
    this.arrive(seat, 1)
    this.resolveLanding(seat, move.position)
    this.state.stateVersion++
    return { ok: true }
  }

  /** Trả đủ thuê rồi: còn đủ CR thì hỏi mua lại, không thì đi tiếp (BR-CN27-02). */
  private offerTakeOver(playerId: string, tile: number) {
    const { owners, levels } = this.holdings()
    const price = canTakeOver({ tile, player: playerId, credits: this.state.players.get(playerId)!.credits, owners, levels })
    if (price === null) this.finishLanding()
    else this.state.turnStep = 'takeover' satisfies TurnStep
  }

  // ---------- Trả nợ, bán nhà đất, phá sản (CN-08) ----------

  private holdings(): Holdings {
    return {
      owners: Object.fromEntries(this.state.owners.entries()),
      levels: Object.fromEntries(this.state.levels.entries()),
    }
  }

  private applyHoldings(h: Holdings) {
    const sync = <T>(map: MapSchema<T>, next: Record<string, T>) => {
      for (const key of [...map.keys()]) if (!(key in next)) map.delete(key)
      for (const [key, value] of Object.entries(next)) if (map.get(key) !== value) map.set(key, value)
    }
    sync(this.state.owners, h.owners)
    sync(this.state.levels, h.levels)
    this.state.festival = festivalAfter(this.state.festival, h.owners)
  }

  /**
   * Người nợ phải trả `amount` cho `creditorId` (rỗng là ngân hàng) (BR-CN08-05): đủ CR thì trả ngay và trả true;
   * bán hết đủ trả thì mở nợ, nhớ việc còn lại; không thì phá sản. Hai trường hợp sau trả false.
   */
  private charge(debtorId: string, creditorId: string, amount: number, reason: DebtReason, next: AfterDebt): boolean {
    const debtor = this.state.players.get(debtorId)
    if (!debtor) return true
    const loan = typeof next === 'object' && 'loan' in next ? next.loan : ''
    const settled = settleCharge(debtor.credits, amount, this.worth(debtorId))
    switch (settled === 'bankrupt' && this.canBeg(debtorId, creditorId, reason, loan) ? 'debt' : settled) {
      case 'pay':
        debtor.credits -= amount
        if (creditorId) this.state.players.get(creditorId)!.credits += amount
        this.log(debtorId, creditorId, amount, reason, reason === 'rent' || reason === 'fee' ? debtor.position : -1)
        this.markPaid(reason, amount)
        return true
      case 'debt': {
        const d = this.state.debt
        d.debtor = debtorId
        d.creditor = creditorId
        d.amount = amount
        d.reason = reason
        d.loan = loan
        d.begged = false
        d.broke = settled === 'bankrupt'
        this.afterDebt = next
        this.state.turnStep = 'debt' satisfies TurnStep
        return false
      }
      case 'bankrupt':
        this.declareBankrupt(debtorId, creditorId)
        return false
    }
  }

  /** CR cộng tiền bán hết phần nhà đất không làm tin (BR-CN35-03). */
  private worth(seat: string): number {
    const h = freeHoldings(this.holdings(), this.loanBook())
    return liquidationValue(seat, this.state.players.get(seat)!.credits, h.owners, h.levels, this.state.round)
  }

  /**
   * Bán hết cũng thiếu mà còn chỗ xoay thì chờ người nợ thay vì loại ngay (BR-CN35-06): chủ nợ là người chơi còn năn nỉ được,
   * hay khoản vay ngân hàng mà trong ván còn ai đó để hỏi vay (YC-171).
   */
  private canBeg(debtorId: string, creditorId: string, reason: DebtReason, loan: string): boolean {
    const human = (id: string) => !this.state.players.get(id)?.bot
    if (!human(debtorId)) return false
    if (!creditorId) return reason === 'repay' && this.state.order.some((id) => id !== debtorId && human(id))
    if (!human(creditorId)) return false
    return reason === 'rent' || (reason === 'repay' && !this.loanBook().find((l) => l.id === loan)?.extended)
  }

  /** Ghi một dòng nhật ký (BR-08): `from` trả `to`, rỗng là ngân hàng. Gọi ở mọi chỗ đổi CR. */
  private log(from: string, to: string, amount: number, reason: LogReason, tile = -1) {
    addLog(this.state, { from, to, amount, reason, tile })
    if (!STAGED.has(reason)) return
    const film = { spray: GameRoom.botDragonMs, sink: GameRoom.sinkMs, lift: GameRoom.liftMs, hatch: GameRoom.hatchMs, tet: GameRoom.tetMs, 'new-year': GameRoom.newYearMs }[reason as string] ?? 0
    if (Date.now() + film <= this.stagedAt) return
    this.stagedAt = Date.now() + film
    this.filmMs = film
  }

  /** Qua hay dừng ở ô 00: nhận lương. `paid`: hàm luật đã cộng vào số dư rồi, chỉ còn ghi nhật ký. */
  private passStart(seat: string, paid = false) {
    if (!paid) this.state.players.get(seat)!.credits += SALARY
    this.log('', seat, SALARY, 'salary')
    // Qua trước đình thì dâng lễ, nhận lương xong mới dâng (BR-CN42-03).
    if (this.isle() === 'tet') this.give(seat, OFFERING, 'offering')
  }

  /** Góp hay mừng: thiếu thì có bao nhiêu đưa bấy nhiêu (BR-CN42-02). */
  private give(seat: string, amount: number, reason: LogReason, tile = -1) {
    const player = this.state.players.get(seat)!
    const paid = gives(amount, player.credits)
    if (paid === 0) return
    player.credits -= paid
    this.log(seat, '', paid, reason, tile)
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
    this.log(d.debtor, d.creditor, d.amount, d.reason as DebtReason, d.reason === 'rent' || d.reason === 'fee' ? debtor.position : -1)
    this.markPaid(d.reason, d.amount)
    const next = this.afterDebt
    const debtorId = d.debtor
    if (d.loan) this.dropLoan(d.loan)
    const forRent = d.reason === 'rent'
    this.clearDebt()
    if (next === null || next === 'finish') {
      if (forRent) this.offerTakeOver(debtorId, debtor.position)
      else this.finishLanding()
    }
    else if ('loan' in next) this.startTurn()
    else this.resolveLanding(debtorId, next.tile)
  }

  private clearDebt() {
    const d = this.state.debt
    d.debtor = ''
    d.creditor = ''
    d.amount = 0
    d.reason = ''
    d.loan = ''
    d.begged = false
    d.broke = false
    this.afterDebt = null
  }

  /** Phá sản (BR-CN08-06, -07): chia tài sản, ra khỏi thứ tự lượt; còn một người thì kết thúc ván. */
  private declareBankrupt(playerId: string, creditorId: string, reason: '' | 'surrender' | 'removed' = '') {
    const player = this.state.players.get(playerId)
    if (!player) return
    // Ô làm tin về đúng người cho vay trước, phần còn lại mới chia (BR-CN35-07).
    for (const l of this.loanBook()) if (l.borrower === playerId) this.seize(l)
    this.setLoans(loansAfterExit(playerId, creditorId, this.loanBook()))
    const r = bankrupt(playerId, creditorId, player.credits, this.holdings(), this.state.round)
    this.applyHoldings(r.holdings)
    if (creditorId) this.state.players.get(creditorId)!.credits += r.toCreditor
    this.log(playerId, creditorId, player.credits, reason || 'bankrupt')
    // Tiền bán nhà là ngân hàng trả thẳng cho chủ nợ (BR-CN08-06).
    if (creditorId && r.toCreditor > player.credits) this.log('', creditorId, r.toCreditor - player.credits, 'bankrupt')
    player.credits = 0
    player.bankrupt = true
    player.place = this.state.order.length
    player.outRound = this.state.round
    player.outBy = reason || 'bankrupt'
    player.absent = false
    player.bot = false
    player.signalLost = false
    player.signalTries = 0
    this.leaveRing(player)
    for (const card of player.cards) this.decks = returnCard(this.decks, card)
    player.cards.clear()
    this.state.lastBankrupt.player = playerId
    this.state.lastBankrupt.creditor = creditorId
    this.state.lastBankrupt.reason = reason
    // Người ngoài lượt rời ván thì nợ và quyền tung tiếp của người đang tới lượt giữ nguyên (CN-12, AC-17).
    if (this.state.turn === playerId || this.state.debt.debtor === playerId) {
      this.clearDebt()
      this.rollAgainAfterDecision = false
      this.mayClimb = false
    }

    const order = [...this.state.order]
    const remaining = order.filter((id) => id !== playerId)
    const winner = winnerOf(remaining)
    const passed = this.state.turn === playerId
    if (passed) this.passTurn(order, !winner)
    this.state.order.clear()
    this.state.order.push(...remaining)
    if (passed && !winner) this.startTurn()
    if (winner) {
      this.closeTribute()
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

  /** Bán các món đã chọn rồi trả nợ, trong một lần; thiếu hay sai một dòng thì không làm gì (BR-CN08-L3). */
  private payDebt(client: Actor, cmd: PayDebtCommand): Result {
    const denied = this.checkTurn(client, cmd)
    if (denied) return denied
    if (this.state.turnStep !== 'debt') return { ok: false, reason: 'no-debt' }
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    // Bán hết cũng không đủ mà không bán gì là chịu thua (BR-CN35-06).
    if (this.state.debt.broke && cmd.sales.length === 0 && player.credits < this.state.debt.amount) {
      this.declareBankrupt(seat, this.state.debt.creditor)
      this.state.stateVersion++
      return { ok: true }
    }
    const pledged = pledgedTiles(this.loanBook())
    if (cmd.sales.some((s) => pledged.includes(s.tile))) return { ok: false, reason: 'tile-pledged' }
    const r = checkSales(cmd.sales, seat, this.holdings(), this.state.round)
    if (!r.ok) return { ok: false, reason: r.reason }
    if (player.credits + r.raised < this.state.debt.amount) return { ok: false, reason: 'not-enough-credits' }
    for (const { tile, levels, land } of cmd.sales) {
      if (levels > 0) this.log('', seat, levels * houseSaleValue(tile, this.state.round), 'sell', tile)
      if (land) this.log('', seat, landSaleValue(tile, this.state.round), 'sell-land', tile)
    }
    player.credits += r.raised
    this.applyHoldings(r.holdings)
    this.trySettleDebt()
    this.state.stateVersion++
    return { ok: true }
  }

  // ---------- Thẻ và ô mất tiền (CN-07) ----------

  /** Lật một trong 4 lá úp của bộ ở ô đang đứng rồi áp ngay; Thẻ thông hành thì giữ lại (BR-CN07-M2). */
  private pickCard(client: Actor, cmd: PickCardCommand): Result {
    const denied = this.checkStep(client, cmd, 'card', 'no-card-offer')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    const t = BOARD[player.position]
    if (t?.kind !== 'event') return { ok: false, reason: 'no-card-offer' }
    const { card, offer, decks } = pickCard(this.decks, t.deck, cmd.index, GameRoom.random)
    this.decks = isPass(card) ? decks : returnCard(decks, card)
    this.state.stateVersion++
    const last = this.state.lastCard
    last.seq = this.state.stateVersion
    last.player = seat
    last.card = card
    last.amount = 0
    last.paid = 0
    last.offer.clear()
    last.offer.push(...offer)
    last.index = cmd.index
    last.tile = -1
    last.target = ''
    // Bot chờ các máy lật xong như chờ xóc xong.
    this.rolledAt = Date.now()
    this.rolls++
    this.applyCard(seat, player, card)
    return { ok: true }
  }

  private applyCard(seat: string, player: PlayerState, card: string) {
    const { kind } = CARDS[card]!.effect
    const last = this.state.lastCard
    const h = this.holdings()
    const levels = Object.keys(h.owners).filter((tile) => h.owners[tile] === seat).map((tile) => h.levels[tile] ?? 0)
    const amount = cardAmount(card, levels, player.credits)
    last.amount = amount
    const move = cardMove(card, player.position, this.isle())
    if (move) {
      const steps = kind === 'back' ? 1 : stepsTo(player.position, move.position, this.isle())
      player.position = move.position
      last.tile = move.position
      this.log(seat, '', 0, 'card-move', move.position)
      if (move.passedSalary) this.passStart(seat)
      this.arrive(seat, steps)
      return this.resolveLanding(seat, move.position)
    }
    switch (kind) {
      case 'keep':
        player.cards.push(card)
        break
      case 'lost':
        return this.arrest('lost-card')
      case 'pick': {
        // Còn đúng một đối thủ thì khỏi hỏi (BR-CN36-02).
        const others = this.state.order.filter((id) => id !== seat)
        if (others.length > 1) {
          this.state.turnStep = 'point' satisfies TurnStep
          return
        }
        this.point(seat, others[0]!)
        break
      }
      case 'gain':
        player.credits += amount
        this.log('', seat, amount, 'card')
        break
      case 'collect':
      case 'share':
        // Giữa người với người thì có bao nhiêu đưa bấy nhiêu, không ai mang nợ vì lá này (BR-CN07-M4).
        last.amount = 0
        for (const id of this.state.order) {
          if (id === seat) continue
          const other = this.state.players.get(id)!
          const [from, to] = kind === 'collect' ? [other, player] : [player, other]
          const paid = Math.min(from.credits, amount)
          if (paid === 0) continue
          from.credits -= paid
          to.credits += paid
          last.amount += paid
          this.log(kind === 'collect' ? id : seat, kind === 'collect' ? seat : id, paid, 'card')
        }
        last.paid = last.amount
        break
      case 'raise':
      case 'collapse': {
        const tile = cardLot(kind, seat, h)
        if (tile === null) break
        const level = levelOf(h.levels, tile) + (kind === 'raise' ? 1 : -1)
        if (level > 0) this.state.levels.set(String(tile), level)
        else this.state.levels.delete(String(tile))
        last.tile = tile
        this.log(seat, '', 0, kind === 'raise' ? 'card-up' : 'card-down', tile)
        break
      }
      default:
        // Thiếu CR thì vào bảng trả nợ (BR-CN08-05), không trả từng phần.
        if (amount > 0 && !this.charge(seat, '', amount, 'card', 'finish')) return
    }
    this.finishLanding()
  }

  /** Chọn người cho lá chỉ mặt vừa rút (CN-36). */
  private pointAt(client: Actor, cmd: PointAtCommand): Result {
    const step = this.state.turnStep
    if (step === 'blow' || step === 'swap') return this.moveRival(client, cmd, step)
    if (step === 'comet') return this.pullTo(client, cmd)
    const denied = this.checkStep(client, cmd, 'point', 'no-point')
    if (denied) return denied
    const seat = this.seatOf(client)
    if (cmd.to === seat || !this.state.order.includes(cmd.to)) return { ok: false, reason: 'bad-target' }
    this.point(seat, cmd.to)
    this.state.stateVersion++
    this.finishLanding()
    return { ok: true }
  }

  private point(seat: string, target: string) {
    const last = this.state.lastCard
    const credits = Object.fromEntries([...this.state.players].map(([id, p]) => [id, p.credits]))
    last.target = target
    last.paid = 0
    for (const { from, to, amount } of pointCard(last.card, seat, target, credits)) {
      this.state.players.get(from)!.credits -= amount
      if (to) this.state.players.get(to)!.credits += amount
      last.paid += amount
      this.log(from, to, amount, 'card')
    }
  }

  // ---------- Lì xì (CN-36) ----------

  /** Ai cũng lì xì được, không cần tới lượt; người đang thiếu nợ nhận đủ thì tự trả (BR-CN36-01). */
  private giveGift(client: Client, cmd: GiveGiftCommand): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const seat = this.seatOf(client)
    const giver = this.state.players.get(seat)
    if (!giver) return { ok: false, reason: 'no-seat' }
    const { to, amount, line } = cmd
    const check = checkGift({ from: seat, to, amount, line }, { active: [...this.state.order], credits: giver.credits, debtor: this.state.debt.debtor })
    if (!check.ok) return check
    giver.credits -= amount
    this.state.players.get(to)!.credits += amount
    this.log(seat, to, amount, 'gift')
    this.state.stateVersion++
    Object.assign(this.state.lastGift, { seq: this.state.stateVersion, from: seat, to, amount, line })
    if (this.state.debt.debtor === to) {
      this.trySettleDebt()
      this.markBroke()
      // Đủ tiền rồi thì thôi năn nỉ, thôi xin khất.
      if (!this.state.debt.debtor && (this.state.trade.kind === 'rent' || this.state.trade.kind === 'extend')) this.closeTrade('cancelled')
    }
    return { ok: true }
  }

  /** Phạt Nguội, Mùa Cưới: trả ngân hàng; thiếu thì vào bảng trả nợ (BR-CN07-L2, BR-CN08-05). */
  private chargeFee(playerId: string, amount: number): boolean {
    const last = this.state.lastFee
    last.player = playerId
    last.fee = amount
    last.paid = 0
    return this.charge(playerId, '', amount, 'fee', 'finish')
  }

  /** Dùng Thẻ thông hành để ra khỏi Mất tín hiệu, trước khi tung (BR-CN07-04). */
  private useCard(client: Client, cmd: UseCardCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    if (this.state.turnStep !== 'roll') return { ok: false, reason: 'must-end-turn' }
    const player = this.state.players.get(this.seatOf(client))
    if (!player) return { ok: false, reason: 'no-seat' }
    if (!player.signalLost) return { ok: false, reason: 'not-signal-lost' }
    const r = usePass([...player.cards], cmd.cardId, this.decks)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.cards.clear()
    player.cards.push(...r.held)
    this.decks = r.decks
    player.signalLost = false
    player.signalTries = 0
    this.setLastSignal(this.seatOf(client), 'card', 0, 0, 0)
    this.state.stateVersion++
    return { ok: true }
  }

  // ---------- Mất tín hiệu (CN-06) ----------

  /** Cai ngục tới bắt: lượt dừng ở đây tới khi chịu đi (BR-CN06-M1). */
  private arrest(reason: ArrestReason) {
    this.rollAgainAfterDecision = false
    this.state.arrest = reason
    this.state.turnStep = 'arrest' satisfies TurnStep
  }

  /** Chịu đi theo cai ngục: ra ô 10, hết lượt. */
  private goJail(client: Actor, cmd: Command): Result {
    const denied = this.checkStep(client, cmd, 'arrest', 'not-arrested')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    player.position = SIGNAL_LOST_TILE
    this.enterSignalLost(seat, player, this.state.arrest as ArrestReason)
    // Các máy còn diễn xe chở ra tù: bot chờ như sau một lần tung.
    this.rolledAt = Date.now()
    this.state.arrest = ''
    this.state.stateVersion++
    return { ok: true }
  }

  /** Không chịu đi: mất tiền, cai ngục vẫn đứng đó (BR-CN06-M2). */
  private refuseJail(client: Actor, cmd: Command): Result {
    const denied = this.checkStep(client, cmd, 'arrest', 'not-arrested')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    const fine = refuseFine(player.credits)
    player.credits -= fine
    this.log(seat, '', fine, 'refuse')
    this.state.stateVersion++
    return { ok: true }
  }

  private enterSignalLost(playerId: string, player: PlayerState, reason: ArrestReason) {
    player.signalLost = true
    player.signalTries = 0
    this.leaveRing(player)
    this.mayClimb = false
    this.rollAgainAfterDecision = false
    this.setLastSignal(playerId, reason, 0, 0, 0)
    this.log(playerId, '', 0, reason)
    this.state.turnStep = 'end' satisfies TurnStep
  }

  /** Tung khi Mất tín hiệu: ra đôi hay trượt lần 3 thì đi và xử lý ô, không tung tiếp; trượt lần 1, 2 thì hết lượt. */
  private rollWhileLost(playerId: string, player: PlayerState, dice: Dice) {
    const r = rollWhileLost({ position: player.position, credits: player.credits, tries: player.signalTries }, dice, this.isle())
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
    if (r.passedSalary) this.passStart(playerId, true)
    this.arrive(playerId, dice[0] + dice[1])
    if (r.reason === 'forced' && r.paid < SIGNAL_FEE) {
      // Thiếu 50 CR ở lần trượt thứ ba (không kể của vừa nhặt trên đường): hoàn phần đã trừ, mở nợ đủ 50; quân đã đi, trả xong mới xử lý ô (BR-CN08-05).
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

  /** Máy chủ tự thu thuê: trừ người đứng, cộng chủ; thiếu thì vào bảng trả nợ (BR-CN04-05, BR-CN08-05). */
  private collectRent(payerId: string, tile: number): boolean {
    const h = this.holdings()
    const due = rentOf({
      tile,
      ...h,
      round: this.state.round,
      diceTotal: [...this.state.lastRoll].reduce((sum, d) => sum + d, 0),
      festival: this.state.festival,
    })
    if (!due || !this.state.players.get(payerId)) return true
    const last = this.state.lastRent
    last.tile = tile
    last.payer = payerId
    last.owner = due.owner
    const { rent, cut } = this.cutRent(payerId, tile, due.rent)
    last.rent = rent
    last.cut = cut
    last.paid = 0
    last.doubled = due.doubled
    last.festival = due.festival
    last.stations = due.stations
    last.utilities = due.utilities
    last.level = due.level
    last.late = rentFactor(this.state.round) > 1
    const payer = this.state.players.get(payerId)!
    if (cut && rent === 0) {
      // Ô ngập nước, rồng con đậu hay ô bị khóa: khỏi trả, cũng không hỏi mua lại; vảy và thẻ giữ nguyên (BR-CN41-04).
      this.log(payerId, due.owner, 0, 'free', tile)
      this.finishLanding()
      return false
    }
    if (payer.scale && rent > 0) {
      // Vảy Rồng đỡ cho lần này: không mất tiền, cũng không hỏi mua lại (BR-CN39-03).
      payer.scale = false
      this.log(payerId, due.owner, 0, 'shield', tile)
      this.finishLanding()
      return false
    }
    if (cut === 'card') {
      payer.half = false
      this.log(payerId, due.owner, 0, 'half', tile)
    }
    return this.charge(payerId, due.owner, rent, 'rent', 'finish')
  }

  /** Xong việc ở ô vừa đứng: ra đôi thì tung tiếp, không thì chờ Kết thúc lượt. */
  private finishLanding() {
    if (this.mayClimb) {
      this.mayClimb = false
      this.state.turnStep = 'climb' satisfies TurnStep
      return
    }
    this.state.turnStep = (this.rollAgainAfterDecision ? 'roll' : 'end') satisfies TurnStep
    this.rollAgainAfterDecision = false
  }

  private endTurn(client: Actor, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    if (this.state.turnStep !== 'end') return { ok: false, reason: 'must-roll' }

    const player = this.state.players.get(this.seatOf(client))
    if (player) {
      player.doubles = 0
      this.state.sky.last = player.position
    }
    const order = [...this.state.order]
    this.passTurn(order)
    this.startTurn()
    this.state.stateVersion++
    return { ok: true }
  }

  /** Chuyển lượt sang người kế trong `order` (thứ tự trước khi loại ai); quay về đầu thì sang vòng mới (CN-24). */
  private passTurn(order: readonly string[], countRound = true) {
    const from = this.state.turn
    const to = order[(order.indexOf(from) + 1) % order.length] ?? ''
    this.state.turn = to
    this.state.turnStep = 'roll' satisfies TurnStep
    if (!countRound || !startsNewRound(order, from, to)) return
    this.state.round++
    this.newRound()
  }

  // ---------- Chuyện lúc sang vòng (CN-37, CN-38) ----------

  /**
   * Sang vòng mới, trước khi thu nợ tới hạn (BR-CN38-10): trộm chạy, rồng phun nước, bão vào, tin bão, vali dạt vào,
   * bà con thương, rồi rồng đòi cống. Map Tết thì tiền của ngày hôm đó thay cho trộm, rồng, bão. Riêng cống phải chờ cả bàn chọn: `startTurn` đợi nó xong.
   */
  private newRound() {
    const { round } = this.state
    const left = [...this.state.players].filter(([, p]) => !p.bankrupt)
    const purses = () => Object.fromEntries(left.map(([id, p]) => [id, p.credits]))
    const isle = this.isle()
    if (isle === 'tet') this.tetRound(left)
    else this.dragonRound(left, purses)
    const tile = driftAt(round, this.state.drift, left.map(([, p]) => p.position), GameRoom.random)
    if (tile >= 0) {
      this.state.drift = tile
      this.log('', '', 0, 'drift-in', tile)
    }
    const poor = poorestAt(round, purses(), this.holdings())
    if (poor) {
      const { card, decks } = kindCard(this.decks)
      this.decks = decks
      const amount = cardAmount(card, [])
      this.state.players.get(poor)!.credits += amount
      this.log('', poor, amount, 'kin')
      this.setLuck('kin', poor, card)
    }
    if (isle === 'tet') return
    const asked = tributeSeats(round, purses())
    const payers = asked.filter((id) => !this.state.players.get(id)!.pardon)
    // Tòa Sen đỡ một lần đòi cống; còn một nhà thì rồng cũng tha, không ai để mà nhìn nhau (BR-CN41-07).
    for (const id of asked) {
      if (payers.includes(id)) continue
      this.state.players.get(id)!.pardon = false
      this.log(id, '', 0, 'pardoned')
    }
    if (payers.length < 2) return
    this.offers.clear()
    this.state.tribute.seats.push(...payers)
  }

  /** Map Tết: góp lồng đèn, giao thừa, lân tới nhà, rồi lì xì (BR-CN42-01). */
  private tetRound(left: [string, PlayerState][]) {
    const { round } = this.state
    const playing = left.map(([id]) => id)
    if (round === LANTERN_ROUND) for (const id of playing) this.give(id, LANTERN_GIFT, 'lanterns')
    if (round === NEW_YEAR_ROUND) {
      for (const [, p] of left) p.credits += NEW_YEAR_GIFT
      this.log('', '', NEW_YEAR_GIFT, 'new-year')
    }
    if (round < LION_FROM) return
    const lot = lionLot(this.holdings(), playing, GameRoom.random)
    if (lot >= 0) this.give(this.state.owners.get(String(lot))!, LION_GIFT, 'lion', lot)
    const lucky = luckyOne(playing, GameRoom.random)
    if (!lucky) return
    this.state.players.get(lucky)!.credits += LUCKY_GIFT
    this.log('', lucky, LUCKY_GIFT, 'lucky')
  }

  /** Trộm chạy, rồng phun nước hay bay ngang, bão vào, tin bão. */
  private dragonRound(left: [string, PlayerState][], purses: () => Record<string, number>) {
    const { round } = this.state
    const isle = this.isle()
    // Trên trời không có trộm, không có bão (YC-186).
    if (isle !== 'sky') this.runThief(left)
    if (round === ANGRY_ROUND && !isle) this.log('', '', 0, 'anger')
    const gift = sprayAt(round)
    if (gift > 0) {
      for (const [, p] of left) p.credits += gift
      this.log('', '', gift, 'spray')
    }
    const flies = gift > 0 || tributeSeats(round, purses()).length > 0
    if (isle === 'broken' && flies) {
      this.pushRifts(left)
      this.moveFlood()
    }
    if (isle === 'sky') this.skyRound(left, flies)
    this.landStorm()
    const side = isle === 'sky' ? -1 : stormWarning(round, this.holdings(), GameRoom.random)
    if (side >= 0) {
      this.state.storm = side
      this.log('', '', 0, 'storm-warn', stormLots(side, this.holdings())[0])
    }
  }

  /** Rồng dìm đảo; đảo nổi lên vỡ bốn, nhà cao nhất của mỗi người mất một cấp (BR-CN39-02). */
  private sink(seats: string[]) {
    this.state.isle = 'broken' satisfies Isle
    this.log('', '', 0, 'sink')
    for (const { seat, tile } of sinkHits(seats, this.holdings())) {
      const level = this.state.levels.get(String(tile))! - 1
      if (level > 0) this.state.levels.set(String(tile), level)
      else this.state.levels.delete(String(tile))
      this.log(seat, '', 0, 'quake', tile)
    }
  }

  /** Rồng lên giữa hồ thì sóng dội qua khe: ai đứng ở đó lùi ba ô, tiền thưởng và cống vẫn như mọi người (BR-CN39-04). */
  private pushRifts(left: [string, PlayerState][]) {
    for (const [id, p] of left) {
      if (!riftOf(p.position)) continue
      p.position = pushedBack(p.position)
      this.log(id, '', 0, 'wave', p.position)
    }
  }

  /** Nước dâng: rồng tới thì một mảnh khác ngập, tới vòng 60 thì rút hẳn (BR-CN39-08). */
  private moveFlood() {
    const was = this.state.flood
    const flood = floodAt(this.state.round, was, GameRoom.random)
    if (flood === was) return
    this.state.flood = flood
    if (flood >= 0) this.log('', '', 0, 'flood', pieceTiles(flood)[0]!)
    else this.log('', '', 0, 'ebb')
  }

  private runThief(left: [string, PlayerState][]) {
    const { thief, round } = this.state
    const free = left.filter(([, p]) => !p.signalLost).map(([id, p]) => ({ id, position: p.position, credits: p.credits }))
    const was = { tile: thief.tile, bag: thief.bag, back: thief.back }
    const r = thiefMove(was, round, free, GameRoom.random, this.isle())
    if (r.thief === was) return
    Object.assign(thief, r.thief)
    this.log('', '', 0, 'thief', r.thief.tile)
    for (const { id, amount } of r.robbed) {
      this.state.players.get(id)!.credits -= amount
      this.log(id, '', amount, 'rob')
    }
  }

  private landStorm() {
    const { storm, levels, owners } = this.state
    if (storm < 0) return
    this.state.storm = -1
    for (const tile of stormHits(storm, this.holdings())) {
      const key = String(tile)
      const level = levels.get(key)! - 1
      if (level > 0) levels.set(key, level)
      else levels.delete(key)
      this.log(owners.get(key) ?? '', '', 0, 'storm', tile)
    }
  }

  /** Vừa đi `steps` ô tới chỗ đang đứng: nhặt vali trên đường, bắt trộm ở đúng ô đó (BR-CN38-05, -06). */
  private arrive(seat: string, steps: number) {
    const player = this.state.players.get(seat)!
    const { drift, thief, round } = this.state
    if (passes(player.position, steps, drift, this.isle())) {
      const pass = takePass(this.decks)
      const lot = cardLot('raise', seat, this.holdings())
      const item = openDrift(GameRoom.random, { pass: !!pass, brick: lot !== null, scale: !player.scale })
      const { gift } = DRIFTS[item]!
      const amount = driftAmount(item, round, player.credits)
      this.state.drift = -1
      player.credits += amount
      if (gift === 'pass' && pass) {
        this.decks = pass.decks
        player.cards.push(pass.card)
      }
      if (gift === 'scale') player.scale = true
      const raised = gift === 'brick' && lot !== null ? lot : -1
      if (raised >= 0) this.state.levels.set(String(raised), levelOf(this.holdings().levels, raised) + 1)
      this.log(amount < 0 ? seat : '', amount < 0 ? '' : seat, Math.abs(amount), 'drift', drift)
      this.setLuck('drift', seat, String(item), raised)
    }
    const caught = catchThief(thief, player.position, round)
    if (caught) {
      Object.assign(thief, caught.thief)
      player.credits += caught.bag
      this.log('', seat, caught.bag, 'catch', player.position)
    }
    this.scare(seat, player)
  }

  // ---------- Ma cháy túi (CN-40) ----------

  /** Người phá sản đang làm ma; bỏ cuộc hay được cho rời ván thì không (BR-CN40-01). */
  private ghosts(): Ghost[] {
    return [...this.state.players].filter(([, p]) => p.bankrupt && p.outBy === 'bankrupt').map(([id, p]) => ({ id, tile: p.haunt }))
  }

  /** Ma dời chỗ: không cần tới lượt, mỗi vòng một lần (BR-CN40-03). */
  private haunt(client: Client, cmd: HauntCommand): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const ghosts = this.ghosts()
    const seat = this.seatOf(client)
    if (!ghosts.some((g) => g.id === seat)) return { ok: false, reason: 'not-ghost' }
    const player = this.state.players.get(seat)!
    if (player.hauntRound === this.state.round) return { ok: false, reason: 'already-haunted' }
    if (!canHaunt(cmd.tile, ghosts)) return { ok: false, reason: 'bad-target' }
    player.haunt = cmd.tile
    player.hauntRound = this.state.round
    this.state.stateVersion++
    return { ok: true }
  }

  /** Vừa tới chỗ ma ám thì rơi tiền cho người nghèo nhất (BR-CN40-04, -05). */
  private scare(seat: string, player: PlayerState) {
    const { players, round } = this.state
    const ghost = ghostAt(player.position, this.ghosts(), this.isle())
    if (!ghost) return
    const order = [...this.state.order]
    const { to, amount } = scare(seat, Object.fromEntries(order.map((id) => [id, players.get(id)!.credits])), order, this.holdings(), round)
    player.credits -= amount
    if (to) players.get(to)!.credits += amount
    players.get(ghost)!.scares++
    this.log(seat, to, amount, 'scare', player.position)
    Object.assign(this.state.lastScare, { seq: this.state.stateVersion + 1, ghost, victim: seat, to, amount, tile: player.position })
  }

  private setLuck(kind: 'drift' | 'kin', player: string, item: string, tile = -1) {
    Object.assign(this.state.lastLuck, { seq: this.state.stateVersion + 1, kind, player, item, tile })
  }

  /** Chọn phần góp cống: ai cũng chọn được, không theo lượt; chọn rồi thì thôi, không ai biết là bao nhiêu (BR-CN38-02). */
  private offerTribute(client: Actor, cmd: OfferTributeCommand): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const seat = this.seatOf(client)
    const { seats, chosen } = this.state.tribute
    if (!seats.includes(seat)) return { ok: false, reason: 'no-tribute' }
    if (chosen.includes(seat)) return { ok: false, reason: 'already-offered' }
    if (!tributeChoices(this.state.round).includes(cmd.amount)) return { ok: false, reason: 'bad-command' }
    if (cmd.amount > this.state.players.get(seat)!.credits) return { ok: false, reason: 'not-enough-credits' }
    this.offer(seat, cmd.amount)
    this.state.stateVersion++
    this.revealTribute()
    return { ok: true }
  }

  private offer(seat: string, amount: number) {
    this.offers.set(seat, amount)
    this.state.tribute.chosen.push(seat)
  }

  /** Mọi nhà chọn xong thì lật, thu tiền, rồi người mở vòng mới được đi. */
  private revealTribute() {
    const { seats, chosen } = this.state.tribute
    if (seats.length === 0 || seats.some((id) => !chosen.includes(id))) return
    const { players } = this.state
    const r = settleTribute(Object.fromEntries(seats.map((id) => [id, this.offers.get(id)!])), Object.fromEntries([...players].map(([id, p]) => [id, p.credits])), tributeShare(this.state.round), GameRoom.random)
    const last = this.state.lastTribute
    Object.assign(last, { seq: this.state.stateVersion, need: r.need, total: r.total, victim: r.victim })
    last.seats.clear()
    last.seats.push(...seats)
    last.gave.clear()
    last.gave.push(...seats.map((id) => r.gave[id]!))
    for (const id of seats) {
      const amount = r.paid[id]!
      if (amount === 0) continue
      players.get(id)!.credits -= amount
      this.log(id, '', amount, id === r.victim ? 'snatch' : 'tribute')
    }
    this.closeTribute()
    this.startTurn()
  }

  private closeTribute() {
    this.state.tribute.seats.clear()
    this.state.tribute.chosen.clear()
    this.offers.clear()
  }

  // ---------- Kiểu đảo của vòng 21, đảo bay thánh quang (CN-41) ----------

  private isle(): Isle {
    return this.state.isle as Isle
  }

  private chooser(): string {
    return isleChooser([...this.state.players].map(([id, p]) => ({ id, connected: p.connected, outBy: p.outBy })))
  }

  /** Chủ phòng chọn kiểu đảo cho cả bàn; không cần tới lượt (BR-CN41-01). */
  private pickIsle(client: Client, cmd: PickIsleCommand): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    if (this.state.turnStep !== 'isle') return { ok: false, reason: 'no-isle' }
    if (this.seatOf(client) !== this.chooser()) return { ok: false, reason: 'not-host' }
    this.shapeIsle(cmd.isle)
    return { ok: true }
  }

  private shapeIsle(isle: PickIsleCommand['isle']) {
    if (isle === 'sky') this.lift()
    else if (isle === 'tet') this.feast()
    else this.sink([...this.state.order])
    this.state.stateVersion++
    this.startTurn()
  }

  /** Rồng kéo đảo lên trời: nhà cửa giữ nguyên, trộm và bão ở lại dưới biển. */
  private lift() {
    const { sky } = this.state
    this.state.isle = 'sky' satisfies Isle
    Object.assign(this.state.thief, { ...NO_THIEF, back: 0 })
    this.state.storm = -1
    sky.side = nextSide(-1, this.state.round, GameRoom.random)
    this.log('', '', 0, 'lift')
  }

  /** Cả làng về ăn Tết: nhà cửa, quân, vali giữ nguyên; trộm và bão ở lại ngoài biển (CN-42). */
  private feast() {
    this.state.isle = 'tet' satisfies Isle
    Object.assign(this.state.thief, { ...NO_THIEF, back: 0 })
    this.state.storm = -1
    this.log('', '', 0, 'tet')
  }

  /** Sang vòng trên trời: rồng mẹ bay thì trứng nứt và đổi cạnh nhìn, rồng con ăn hay đậu lên một nhà (BR-CN41-02, -03). */
  private skyRound(left: [string, PlayerState][], flies: boolean) {
    const { sky, round } = this.state
    for (const [tile, until] of [...sky.locks]) if (until < round) sky.locks.delete(tile)
    if (flies) {
      sky.side = nextSide(sky.side, round, GameRoom.random)
      if (sky.hatched === 0) {
        sky.cracks++
        if (sky.cracks >= EGG_CRACKS) sky.hatched = round
        this.log('', '', 0, sky.hatched ? 'hatch' : 'crack')
      }
    }
    if (eatsAt(round, sky.hatched))
      for (const [id, p] of left) {
        const bite = Math.min(HATCHLING_FOOD, p.credits)
        if (bite === 0) continue
        p.credits -= bite
        this.log(id, '', bite, 'feed')
      }
    sky.home = perchAt(round, sky.hatched, sky.home, this.holdings(), GameRoom.random)
    if (sky.home >= 0) this.log('', '', 0, 'perch', sky.home)
  }

  /** Tiền thuê ở ô này sau khi giảm; đảo vỡ thì ô ngập khỏi trả, dưới đất thì giữ nguyên. */
  private cutRent(payer: string, tile: number, rent: number) {
    if (this.isle() === 'broken' && isFlooded(tile, this.state.flood)) return { rent: 0, cut: 'flood' as const }
    if (this.isle() !== 'sky') return { rent, cut: '' as const }
    return skyRent(rent, tile, this.state.round, this.skyLaw(), this.state.players.get(payer)!.half)
  }

  private skyLaw() {
    const { sky } = this.state
    return { hatched: sky.hatched, side: sky.side, home: sky.home, eclipse: sky.eclipse, locks: Object.fromEntries(sky.locks) }
  }

  /** Tiền mừng, trả ngoài lượt của mình: có bao nhiêu trả bấy nhiêu, không ai mang nợ (BR-CN41-06). */
  private payVisit(visitor: string, tile: number, /** Ô Chuông Trời hay Sao Băng: ghi vào nhật ký để biết là tiền mừng */ from: number) {
    const due = rentOf({ tile, ...this.holdings(), round: this.state.round, diceTotal: [...this.state.lastRoll].reduce((a, b) => a + b, 0), festival: this.state.festival })
    const guest = this.state.players.get(visitor)!
    if (!due || due.rent === 0) return
    const treat = treatOf(due.rent, tile, this.state.round, this.skyLaw())
    if (treat === 0) return this.log(visitor, due.owner, 0, 'free', tile)
    const paid = Math.min(treat, guest.credits)
    if (paid === 0) return
    guest.credits -= paid
    this.state.players.get(due.owner)!.credits += paid
    this.log(visitor, due.owner, paid, 'rent', from)
  }

  /** Vào ô mây hay ô sen (BR-CN41-06). */
  private landSky(seat: string, player: PlayerState, power: SkyPower): void {
    const { sky, round, levels } = this.state
    const h = this.holdings()
    const here = player.position
    switch (power) {
      case 'peach': {
        const lot = peachLot(seat, h)
        if (lot !== null) levels.set(String(lot), levelOf(h.levels, lot) + 1)
        this.log('', seat, 0, 'peach', lot ?? -1)
        break
      }
      case 'thunder': {
        const lot = thunderLot(h)
        const level = lot === null ? 0 : levelOf(h.levels, lot) - 1
        if (level > 0) levels.set(String(lot), level)
        else if (lot !== null) levels.delete(String(lot))
        this.log(lot === null ? '' : (h.owners[lot] ?? ''), '', 0, 'thunder', lot ?? -1)
        break
      }
      case 'bell':
        this.log('', seat, 0, 'bell', here)
        for (const id of this.state.order) {
          const at = this.state.players.get(id)!.position
          if (id !== seat && h.owners[at] === seat) this.payVisit(id, at, here)
        }
        break
      case 'wind':
        for (const id of this.state.order) {
          const p = this.state.players.get(id)!
          if (p.signalLost || onLotus(p.position)) continue
          const move = advance(p.position, WIND_STEPS, 'sky')
          p.position = move.position
          this.log(id, '', 0, 'wind', move.position)
          if (move.passedSalary) this.passStart(id)
        }
        break
      case 'rainbow':
      case 'pardon':
        player[power] = true
        this.log('', seat, 0, power, here)
        break
      case 'star':
        player.half = true
        this.log('', seat, 0, 'star', here)
        break
      case 'eclipse':
        sky.eclipse = round
        this.log('', seat, 0, 'eclipse', here)
        break
      case 'mirror':
        if (!canMirror(sky.last)) break
        player.position = sky.last
        this.log(seat, '', 0, 'mirror', sky.last)
        this.arrive(seat, 1)
        return this.resolveLanding(seat, player.position)
      case 'lock':
        if (this.tileChoices(seat, 'lock').length === 0) break
        this.state.turnStep = 'lock' satisfies TurnStep
        return
      case 'comet':
        if (this.riftRivals(seat).length === 0 || cometLot(seat, h, () => 0) === null) break
        this.state.turnStep = 'comet' satisfies TurnStep
        return
      case 'ladder':
        this.state.turnStep = 'ladder' satisfies TurnStep
        return
    }
    this.finishLanding()
  }

  /** Các ô chọn được ở bước này, ô nên chọn đứng đầu; các bước khác thì rỗng. */
  private tileChoices(seat: string, step = this.state.turnStep): number[] {
    return step === 'lock' ? lockChoices(seat, this.holdings()) : step === 'ladder' ? [...STATIONS] : []
  }

  /** Khóa Xích chọn ô để khóa, Thang Xuống chọn bến để về. */
  private pickTile(client: Actor, cmd: PickTileCommand): Result {
    const step = this.state.turnStep === 'ladder' ? 'ladder' : 'lock'
    const denied = this.checkStep(client, cmd, step, 'no-pick')
    if (denied) return denied
    const seat = this.seatOf(client)
    if (!this.tileChoices(seat).includes(cmd.tile)) return { ok: false, reason: 'bad-target' }
    if (step === 'lock') {
      this.state.sky.locks.set(String(cmd.tile), this.state.round + LOCK_ROUNDS)
      this.log(seat, this.state.owners.get(String(cmd.tile))!, 0, 'lock', cmd.tile)
      this.finishLanding()
    } else this.descend(seat, this.state.players.get(seat)!, cmd.tile)
    this.state.stateVersion++
    return { ok: true }
  }

  /** Sao Băng kéo một người về một ô đất của mình; họ trả tiền mừng ở đó. */
  private pullTo(client: Actor, cmd: PointAtCommand): Result {
    const denied = this.checkStep(client, cmd, 'comet', 'no-point')
    if (denied) return denied
    const seat = this.seatOf(client)
    if (!this.riftRivals(seat).includes(cmd.to)) return { ok: false, reason: 'bad-target' }
    const lot = cometLot(seat, this.holdings(), GameRoom.random)
    if (lot !== null) {
      const guest = this.state.players.get(cmd.to)!
      this.leaveRing(guest)
      guest.position = lot
      this.log(seat, cmd.to, 0, 'comet', lot)
      this.payVisit(cmd.to, lot, this.state.players.get(seat)!.position)
    }
    this.state.stateVersion++
    this.finishLanding()
    return { ok: true }
  }

  /** Cầu Vồng: lượt này tự chọn đi mấy ô thay cho tung. */
  private steer(client: Actor, cmd: SteerCommand): Result {
    const denied = this.checkStep(client, cmd, 'steer', 'no-steer')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    player.rainbow = false
    this.rollAgainAfterDecision = false
    this.rolledAt = Date.now()
    this.log(seat, '', 0, 'steer')
    if (player.ringFrom >= 0) this.walkRing(seat, player, ringWalk(this.ringOf(player), cmd.steps), false)
    else {
      const move = advance(player.position, cmd.steps, this.isle())
      player.position = move.position
      if (move.passedSalary) this.passStart(seat)
      if (move.position === TRANSFER_TILE) this.arrest('transfer')
      else {
        this.arrive(seat, cmd.steps)
        this.resolveLanding(seat, move.position)
      }
    }
    this.state.stateVersion++
    return { ok: true }
  }

  /** Đứng ở bến xe: lên vòng sen quanh ổ rồng, hay ở lại. Lên thì chưa tính ô sen đó. */
  private climb(client: Actor, cmd: ClimbCommand): Result {
    const denied = this.checkStep(client, cmd, 'climb', 'no-climb')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    if (cmd.up) {
      player.ringFrom = player.position
      player.ringLeft = LOTUS_COUNT
      player.position = lotusAt(player.position)
      this.log(seat, '', 0, 'climb', player.position)
    }
    this.state.stateVersion++
    this.finishLanding()
    return { ok: true }
  }

  private ringOf(p: PlayerState) {
    return { position: p.position, from: p.ringFrom, left: p.ringLeft, doubles: p.doubles }
  }

  private leaveRing(p: PlayerState) {
    p.ringFrom = -1
    p.ringLeft = 0
  }

  /** Vừa tung ở vòng sen: đi tiếp rồi làm theo ô sen, hay xuống lại bến vừa lên. */
  private walkRing(seat: string, player: PlayerState, r: RingRoll, again: boolean) {
    player.doubles = r.doubles
    if (r.caught) return this.arrest('triple-double')
    this.rollAgainAfterDecision = again
    if (r.down) return this.descend(seat, player, r.position)
    player.position = r.position
    player.ringLeft = r.left
    this.resolveLanding(seat, r.position)
  }

  private descend(seat: string, player: PlayerState, station: number) {
    this.leaveRing(player)
    player.position = station
    this.log(seat, '', 0, 'descend', station)
    this.arrive(seat, 1)
    this.resolveLanding(seat, station, true)
  }

  // ---------- Xây nhà và khách sạn (CN-05) ----------

  /** Người tới lượt đang ở đúng bước `step`; đang chờ quyết định khác thì báo việc phải làm, còn lại trả `reason`. */
  private checkStep(client: Actor, cmd: Command, step: TurnStep, reason: string): Result | null {
    const denied = this.checkTurn(client, cmd)
    if (denied || this.state.turnStep === step) return denied
    return this.pendingDecision() ?? { ok: false, reason }
  }

  /** Xây 1 hoặc 2 cấp ở ô đang đứng (BR-CN05-L1). */
  private build(client: Client, cmd: BuildCommand): Result {
    const denied = this.checkStep(client, cmd, 'build', 'no-build')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    const r = checkBuild({ tile: cmd.tile, add: cmd.levels, position: player.position, player: seat, credits: player.credits, ...this.holdings() })
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits -= r.cost
    this.log(seat, '', r.cost, 'build', cmd.tile)
    this.state.levels.set(String(cmd.tile), r.level)
    this.finishLanding()
    this.state.stateVersion++
    return { ok: true }
  }

  private skipBuild(client: Actor, cmd: Command): Result {
    return this.skipStep(client, cmd, 'build', 'no-build')
  }

  /** Bỏ một bước quyết định: không ai mất gì, lượt đi tiếp. */
  private skipStep(client: Actor, cmd: Command, step: TurnStep, reason: string): Result {
    const denied = this.checkStep(client, cmd, step, reason)
    if (denied) return denied
    this.finishLanding()
    this.state.stateVersion++
    return { ok: true }
  }

  // ---------- Mua ô (CN-03), mua lại (CN-27), hội chợ (CN-26) ----------

  /** Mua ô đang đứng, kèm xây 1 nhà nếu `build` là 1; tính một lần (BR-CN03-L3). */
  private buy(client: Client, cmd: BuyCommand): Result {
    const denied = this.checkStep(client, cmd, 'buy', 'no-offer')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    const tile = player.position
    const r = purchase(player.credits, tile, cmd.build)
    if (!r.ok) return { ok: false, reason: r.reason }
    player.credits = r.credits
    this.state.owners.set(String(tile), seat)
    this.log(seat, '', r.price, 'buy', tile)
    if (cmd.build) {
      this.state.levels.set(String(tile), 1)
      this.log(seat, '', r.buildCost, 'build', tile)
    }
    this.finishLanding()
    this.state.stateVersion++
    return { ok: true }
  }

  /** Bỏ qua: ô vẫn vô chủ, không đấu giá (YC-68). */
  private decline(client: Actor, cmd: Command): Result {
    return this.skipStep(client, cmd, 'buy', 'no-offer')
  }

  /** Mua lại ô vừa trả thuê, nhà giữ nguyên; chủ cũ không từ chối được (YC-70). */
  private takeOver(client: Client, cmd: Command): Result {
    const denied = this.checkStep(client, cmd, 'takeover', 'no-takeover')
    if (denied) return denied
    const seat = this.seatOf(client)
    const player = this.state.players.get(seat)
    if (!player) return { ok: false, reason: 'no-seat' }
    const tile = player.position
    const price = canTakeOver({ tile, player: seat, credits: player.credits, ...this.holdings() })
    if (price === null) return { ok: false, reason: 'not-enough-credits' }
    const seller = this.state.owners.get(String(tile))!
    player.credits -= price
    this.state.players.get(seller)!.credits += price
    this.state.owners.set(String(tile), seat)
    this.log(seat, seller, price, 'takeover', tile)
    this.payPledge(seller, tile, price)
    this.finishLanding()
    this.state.stateVersion++
    return { ok: true }
  }

  private declineTakeOver(client: Actor, cmd: Command): Result {
    return this.skipStep(client, cmd, 'takeover', 'no-takeover')
  }

  /** Mở hội chợ ở một ô đất của mình: thuê ô đó gấp đôi tới khi có người chọn ô khác (BR-CN26-04). */
  private pickFestival(client: Actor, cmd: PickFestivalCommand): Result {
    const denied = this.checkStep(client, cmd, 'festival', 'no-festival')
    if (denied) return denied
    const seat = this.seatOf(client)
    if (!this.state.players.has(seat)) return { ok: false, reason: 'no-seat' }
    const r = canPickFestival(cmd.tile, seat, this.holdings().owners)
    if (!r.ok) return { ok: false, reason: r.reason }
    this.state.festival = cmd.tile
    this.log(seat, '', 0, 'festival', cmd.tile)
    this.finishLanding()
    this.state.stateVersion++
    return { ok: true }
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
      give: { tiles: [...t.giveTiles], credits: t.giveCredits, cards: [...t.giveCards], prices: [...t.givePrices] },
      get: { tiles: [...t.getTiles], credits: t.getCredits, cards: [...t.getCards], prices: [...t.getPrices] },
    }
  }

  /** Gửi đề nghị: lượt mình, bước `roll`, `end`, `debt`, mỗi lúc một đề nghị (BR-CN09-04). */
  private proposeTrade(client: Client, cmd: ProposeTradeCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision(true)
    if (denied) return denied
    return this.openTrade({ from: this.seatOf(client), to: cmd.to, give: cmd.give, get: cmd.get }, 0)
  }

  /** Người được đề nghị trả giá: hai bên đổi vai, đề nghị mới có 30 giây của nó (BR-CN34-03). */
  private counterTrade(client: Client, cmd: CounterTradeCommand): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const t = this.state.trade
    if (!t.id || t.kind !== '' || t.id !== cmd.tradeId) return { ok: false, reason: 'no-trade' }
    if (this.seatOf(client) !== t.to) return { ok: false, reason: 'not-trade-target' }
    if (t.counters >= TRADE_COUNTERS) return { ok: false, reason: 'counter-limit' }
    return this.haggle(client, this.openTrade({ from: t.to, to: t.from, give: cmd.give, get: cmd.get }, t.counters + 1))
  }

  /** Kiểm rồi đặt đề nghị đang chờ, thay đề nghị cũ nếu đang trả giá. */
  private openTrade(offer: TradeOffer, counters: number): Result {
    // Bot không giao dịch thay người vắng (BR-CN13-02).
    if (this.state.players.get(offer.to)?.bot) return { ok: false, reason: 'seat-is-bot' }
    if (this.hasPledged(offer)) return { ok: false, reason: 'tile-pledged' }
    const check = checkTrade(offer, this.tradeAssets())
    if (!check.ok) return { ok: false, reason: check.reason }

    const t = this.state.trade
    t.kind = ''
    t.giveTiles.clear()
    t.giveTiles.push(...offer.give.tiles)
    t.giveCredits = offer.give.credits
    t.giveCards.clear()
    t.giveCards.push(...offer.give.cards)
    t.givePrices.clear()
    t.givePrices.push(...(offer.give.prices ?? []))
    t.getTiles.clear()
    t.getTiles.push(...offer.get.tiles)
    t.getCredits = offer.get.credits
    t.getCards.clear()
    t.getCards.push(...offer.get.cards)
    t.getPrices.clear()
    t.getPrices.push(...(offer.get.prices ?? []))
    return this.post(offer.from, offer.to, counters)
  }

  /** Ô làm tin không đổi được (BR-CN35-03). */
  private hasPledged(offer: TradeOffer): boolean {
    const pledged = pledgedTiles(this.loanBook())
    return [...offer.give.tiles, ...offer.get.tiles].some((tile) => pledged.includes(tile))
  }

  /** Đặt đề nghị vừa điền làm đề nghị đang chờ, hẹn 30 giây. */
  private post(from: string, to: string, counters: number): Result {
    const t = this.state.trade
    const id = `${this.roomId}-t${this.state.stateVersion}-${Date.now()}`
    t.from = from
    t.to = to
    t.counters = counters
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
    if (t.kind !== '') return this.grant(cmd)
    // Kiểm lại với tài sản hiện tại rồi mới chuyển, một lần (BR-CN09-06).
    const offer = this.pendingOffer()
    const assets = this.tradeAssets()
    if (this.hasPledged(offer) || !checkTrade(offer, assets).ok) {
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
    const net = tradeNet(offer)
    if (net > 0) this.log(offer.from, offer.to, net, 'trade')
    if (net < 0) this.log(offer.to, offer.from, -net, 'trade')
    this.closeTrade('accepted')
    // Người đề nghị đang nợ mà giờ đủ CR thì tự trả (CN-08).
    this.trySettleDebt()
    this.markBroke()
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
    last.kind = t.kind
    t.kind = ''
    t.borrower = ''
    t.amount = 0
    t.rate = 0
    t.term = 0
    t.tile = -1
    t.loan = ''
    t.id = ''
    t.from = ''
    t.to = ''
    t.giveTiles.clear()
    t.giveCredits = 0
    t.giveCards.clear()
    t.givePrices.clear()
    t.getTiles.clear()
    t.getCredits = 0
    t.getCards.clear()
    t.getPrices.clear()
    t.counters = 0
    t.deadline = 0
    this.tradeTimer?.clear()
    this.tradeTimer = undefined
  }

  // ---------- Vay nợ, xin khất, năn nỉ (CN-35) ----------

  private loanBook(): Loan[] {
    return this.state.loans.map(({ id, lender, borrower, amount, due, tile, extended }) => ({ id, lender, borrower, amount, due, tile, extended }))
  }

  private setLoans(loans: readonly Loan[]) {
    this.state.loans.clear()
    this.state.loans.push(...loans.map((l) => new LoanState(l)))
  }

  private dropLoan(id: string) {
    this.setLoans(this.loanBook().filter((l) => l.id !== id))
  }

  private addLoan(l: Pick<Loan, 'lender' | 'borrower' | 'amount' | 'due' | 'tile'>) {
    this.state.loans.push(new LoanState({ ...l, id: `l${this.state.stateVersion}`, extended: false }))
  }

  /** Ô làm tin về người cho vay, nhà đi theo đất; khoản đó hết nợ (BR-CN35-04). */
  private seize(l: Loan) {
    if (l.tile < 0) return
    const tile = String(l.tile)
    if (l.lender) this.state.owners.set(tile, l.lender)
    else {
      this.state.owners.delete(tile)
      this.state.levels.delete(tile)
    }
    this.state.festival = festivalAfter(this.state.festival, this.holdings().owners)
    this.log(l.borrower, l.lender, 0, 'seize', l.tile)
    this.dropLoan(l.id)
  }

  /** Có người mua lại ô làm tin: tiền bán trả khoản đó trước, còn thiếu thì thành khoản không có gì làm tin (BR-CN35-03). */
  private payPledge(seller: string, tile: number, price: number) {
    const l = this.loanBook().find((x) => x.tile === tile)
    if (!l) return
    const paid = Math.min(price, l.amount)
    this.state.players.get(seller)!.credits -= paid
    if (l.lender) this.state.players.get(l.lender)!.credits += paid
    this.log(seller, l.lender, paid, 'repay')
    this.setLoans(this.loanBook().flatMap((x) => (x.id !== l.id ? [x] : paid < l.amount ? [{ ...x, amount: l.amount - paid, tile: -1 }] : [])))
  }

  /** Đầu lượt: trả các khoản vay tới hạn rồi mới tung (BR-CN35-04). */
  private startTurn() {
    if (this.state.phase !== 'playing') return
    this.mayClimb = false
    // Vòng 21: cả bàn chờ chủ phòng chọn kiểu đảo (CN-41).
    if (sinksAt(this.state.round, this.isle())) {
      this.state.turnStep = 'isle' satisfies TurnStep
      return
    }
    // Rồng còn chờ cống: góp xong mới vào lượt (CN-38).
    if (this.state.tribute.seats.length > 0) {
      this.state.turnStep = 'tribute' satisfies TurnStep
      return
    }
    this.state.turnStep = 'roll' satisfies TurnStep
    const seat = this.state.turn
    const l = dueLoan(seat, this.state.round, this.loanBook())
    if (!l) {
      const p = this.state.players.get(seat)
      if (p?.rainbow && !p.signalLost) this.state.turnStep = 'steer' satisfies TurnStep
      return
    }
    if (l.tile >= 0 && this.worth(seat) < l.amount) this.seize(l)
    else if (this.charge(seat, l.lender, l.amount, 'repay', { loan: l.id })) this.dropLoan(l.id)
    else return
    this.startTurn()
  }

  /** Đang nợ thì tính lại xem bán hết có đủ không. */
  private markBroke() {
    const d = this.state.debt
    if (d.debtor) d.broke = this.worth(d.debtor) < d.amount
  }

  /** Vay ngân hàng thì nhận tiền ngay; vay người chơi thì thành đề nghị chờ họ gật (BR-CN35-01, -02). */
  private askLoan(client: Client, cmd: AskLoanCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision(true)
    if (denied) return denied
    const seat = this.seatOf(client)
    if (cmd.to) return this.openLoan(seat, cmd.to, seat, cmd, 0)
    const check = this.loanCheck('', seat, cmd)
    if (!check.ok) return check
    this.lend('', seat, cmd)
    this.state.stateVersion++
    return { ok: true }
  }

  private counterLoan(client: Client, cmd: CounterLoanCommand): Result {
    if (this.state.phase !== 'playing') return { ok: false, reason: 'wrong-phase' }
    const t = this.state.trade
    if (!t.id || t.kind !== 'loan' || t.id !== cmd.tradeId) return { ok: false, reason: 'no-trade' }
    if (this.seatOf(client) !== t.to) return { ok: false, reason: 'not-trade-target' }
    if (t.counters >= TRADE_COUNTERS) return { ok: false, reason: 'counter-limit' }
    return this.haggle(client, this.openLoan(t.to, t.from, t.borrower, cmd, t.counters + 1))
  }

  /** Đếm lần trả giá cho danh hiệu cuối ván (CN-36). */
  private haggle(client: Client, result: Result): Result {
    if (result.ok) this.state.players.get(this.seatOf(client))!.haggled++
    return result
  }

  private loanCheck(lender: string, borrower: string, { amount, rate, term, tile }: LoanTerms): Result {
    return checkLoan(
      { lender, borrower, amount, rate, term, tile },
      { holdings: this.holdings(), loans: this.loanBook(), lenderCredits: this.state.players.get(lender)?.credits ?? 0, active: [...this.state.order], round: this.state.round },
    )
  }

  private openLoan(from: string, to: string, borrower: string, terms: LoanTerms, counters: number): Result {
    if (this.state.players.get(to)?.bot) return { ok: false, reason: 'seat-is-bot' }
    const check = this.loanCheck(borrower === from ? to : from, borrower, terms)
    if (!check.ok) return check
    return this.request('loan', from, to, { borrower, amount: terms.amount, rate: terms.rate, term: terms.term, tile: terms.tile }, counters)
  }

  /** Đặt một lời hỏi vay, xin khất hay năn nỉ vào chỗ đề nghị đang chờ. */
  private request(kind: TradeSnapshot['kind'], from: string, to: string, fields: Partial<Pick<TradeSnapshot, 'borrower' | 'amount' | 'rate' | 'term' | 'tile' | 'loan'>>, counters = 0): Result {
    Object.assign(this.state.trade, { kind, borrower: from, amount: 0, rate: 0, term: 0, tile: -1, loan: '' }, fields)
    return this.post(from, to, counters)
  }

  private lend(lender: string, borrower: string, { amount, rate, term, tile }: LoanTerms) {
    if (lender) this.state.players.get(lender)!.credits -= amount
    this.state.players.get(borrower)!.credits += amount
    this.log(lender, borrower, amount, 'loan', tile)
    this.addLoan({ lender, borrower, amount: loanTotal(amount, rate), due: this.state.round + term, tile })
    this.trySettleDebt()
    this.markBroke()
  }

  /** Trả sớm cả khoản, lúc nào trong lượt mình cũng được (BR-CN35-04). */
  private repayLoan(client: Client, cmd: LoanIdCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision()
    if (denied) return denied
    const seat = this.seatOf(client)
    const l = this.loanBook().find((x) => x.id === cmd.loanId && x.borrower === seat)
    if (!l) return { ok: false, reason: 'no-loan' }
    const player = this.state.players.get(seat)!
    if (player.credits < l.amount) return { ok: false, reason: 'not-enough-credits' }
    player.credits -= l.amount
    if (l.lender) this.state.players.get(l.lender)!.credits += l.amount
    this.log(seat, l.lender, l.amount, 'repay')
    this.dropLoan(l.id)
    this.state.stateVersion++
    return { ok: true }
  }

  /** Xin khất: mỗi khoản một lần, ngân hàng không cho khất (BR-CN35-05). */
  private askExtend(client: Client, cmd: LoanIdCommand): Result {
    const denied = this.checkTurn(client, cmd) ?? this.pendingDecision(true)
    if (denied) return denied
    const seat = this.seatOf(client)
    const l = this.loanBook().find((x) => x.id === cmd.loanId && x.borrower === seat)
    if (!l) return { ok: false, reason: 'no-loan' }
    if (!l.lender) return { ok: false, reason: 'bank-loan' }
    if (l.extended) return { ok: false, reason: 'already-extended' }
    if (this.state.players.get(l.lender)?.bot) return { ok: false, reason: 'seat-is-bot' }
    if (this.state.debt.loan === l.id) {
      if (this.state.debt.begged) return { ok: false, reason: 'already-begged' }
      this.state.debt.begged = true
    }
    return this.request('extend', seat, l.lender, { amount: l.amount, tile: l.tile, loan: l.id })
  }

  /** Năn nỉ tiền thuê: đang thiếu tiền thuê của người chơi, mỗi lần nợ một lần (BR-CN35-06). */
  private begRent(client: Client, cmd: Command): Result {
    const denied = this.checkTurn(client, cmd)
    if (denied) return denied
    const d = this.state.debt
    if (this.state.turnStep !== 'debt' || d.reason !== 'rent' || !d.creditor) return { ok: false, reason: 'no-debt' }
    if (d.begged) return { ok: false, reason: 'already-begged' }
    if (this.state.players.get(d.creditor)?.bot) return { ok: false, reason: 'seat-is-bot' }
    d.begged = true
    return this.request('rent', d.debtor, d.creditor, { amount: d.amount })
  }

  /** Người được hỏi gật đầu: cho vay, cho khất, giảm nửa hay cho ghi nợ tiền thuê. */
  private grant(cmd: TradeIdCommand): Result {
    const { kind, from, to, borrower, amount, rate, term, tile, loan } = this.state.trade
    const d = this.state.debt
    const how = 'how' in cmd ? cmd.how : undefined
    if (kind === 'rent' && !how) return { ok: false, reason: 'bad-command' }
    const lender = borrower === from ? to : from
    const terms = { amount, rate, term, tile }
    const l = this.loanBook().find((x) => x.id === loan)
    const valid = kind === 'loan' ? this.loanCheck(lender, borrower, terms).ok : kind === 'extend' ? !!l : d.debtor === borrower && d.reason === 'rent'
    this.closeTrade(valid ? 'accepted' : 'invalid')
    this.state.stateVersion++
    if (!valid) return { ok: false, reason: 'trade-invalid' }

    if (kind === 'loan') this.lend(lender, borrower, terms)
    else if (kind === 'extend' && l) {
      this.setLoans(this.loanBook().map((x) => (x.id === l.id ? { ...x, due: Math.max(x.due, this.state.round) + EXTRA_ROUNDS, extended: true } : x)))
      this.log(borrower, lender, 0, 'extend')
      if (d.loan === l.id) {
        this.clearDebt()
        this.startTurn()
      }
    } else if (how === 'half') {
      this.state.players.get(lender)!.kind += Math.floor(d.amount / 2)
      d.amount = Math.ceil(d.amount / 2)
      this.state.lastRent.rent = d.amount
      this.log(borrower, lender, 0, 'mercy')
      this.trySettleDebt()
      this.markBroke()
    } else {
      this.addLoan({ lender, borrower, amount, due: this.state.round + OWED_RENT_TERM, tile: -1 })
      this.log(borrower, lender, 0, 'owe')
      this.state.players.get(lender)!.lent += amount
      this.state.players.get(borrower)!.borrowed += amount
      this.clearDebt()
      this.finishLanding()
    }
    return { ok: true }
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
    player.idle = false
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
      const { trade } = this.state
      pause.tradeLeft = trade.id ? Math.max(trade.deadline - now, 0) : 0
      this.stopClocks()
    } else if (!next) this.startClocks()
  }

  private stopClocks() {
    this.tradeTimer?.clear()
    this.tradeTimer = undefined
  }

  /** Chạy lại đồng hồ với thời gian còn lại lúc dừng (AC-10). */
  private startClocks() {
    const { trade, pause } = this.state
    if (trade.id) {
      const ms = Math.max(pause.tradeLeft, MIN_RESUME_MS)
      trade.deadline = Date.now() + ms
      this.armTradeTimer(trade.id, ms)
    }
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
    const { trade, debt } = this.state
    if (trade.id && (trade.from === seat || trade.to === seat)) this.closeTrade('invalid')
    // Người khác đang nợ người rời ván: khoản đó thành nợ ngân hàng.
    if (debt.creditor === seat) debt.creditor = ''
    const creditor = debt.debtor === seat ? debt.creditor : ''
    this.declareBankrupt(seat, creditor, reason)
    this.state.players.get(seat)!.absent = false
    this.absentTimers.get(seat)?.clear()
    this.absentTimers.delete(seat)
    // Chủ ô đang được hỏi mua lại vừa rời: ô không còn của ai để mua lại, lượt đi tiếp.
    const { turn, turnStep, players } = this.state
    if (turnStep === 'takeover' && !this.state.owners.has(String(players.get(turn)?.position))) this.finishLanding()
    // Người cuối cùng chọn được vừa rời: không còn ai để thổi hay đổi chỗ.
    if ((turnStep === 'blow' || turnStep === 'swap' || turnStep === 'comet') && this.state.turn === turn && this.riftRivals(turn).length === 0) this.finishLanding()
    if (turnStep === 'lock' && this.state.turn === turn && this.tileChoices(turn).length === 0) this.finishLanding()
    if (this.state.phase === 'playing') {
      this.leaveTribute(seat)
      this.refreshPause()
      this.settleVote()
    }
  }

  /** Người đang phải góp cống vừa rời ván: bỏ phần của họ, những nhà còn lại góp tiếp. */
  private leaveTribute(seat: string) {
    const { seats, chosen } = this.state.tribute
    if (!seats.includes(seat)) return
    for (const list of [seats, chosen]) if (list.includes(seat)) list.splice(list.indexOf(seat), 1)
    this.offers.delete(seat)
    if (seats.length === 0) this.startTurn()
    else this.revealTribute()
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
    const { phase, pause, order, players, turn, turnStep, debt } = this.state
    if (phase !== 'playing' || pause.reason || ![...order].some((id) => players.get(id)?.connected)) return null
    if (turnStep === 'tribute') {
      const seat = this.awaited().find((id) => players.get(id)?.bot)
      return seat ? { seat, move: { type: 'offerTribute', amount: tributeShare(this.state.round) } } : null
    }
    for (const seat of order) {
      const p = players.get(seat)
      if (!p?.bot) continue
      const move = botMove({
        seat,
        turn,
        step: turnStep as TurnStep,
        shortfall: debt.debtor === seat ? debt.amount - p.credits : 0,
        holdings: this.botHoldings(),
        round: this.state.round,
        rivals: this.rivals(seat),
        options: this.tileChoices(seat),
      })
      if (move) return { seat, move: debt.broke ? { type: 'payDebt', sales: [] } : move }
    }
    return null
  }

  private rivals(seat: string) {
    const { turnStep, order } = this.state
    const others = turnStep === 'blow' || turnStep === 'swap' || turnStep === 'comet' ? this.riftRivals(seat) : order.filter((id) => id !== seat)
    return others.map((id) => ({ id, credits: this.state.players.get(id)!.credits }))
  }

  /** Nhà đất bot được động tới: đang nợ thì trừ các ô làm tin. */
  private botHoldings(): Holdings {
    return this.state.turnStep === 'debt' ? freeHoldings(this.holdings(), this.loanBook()) : this.holdings()
  }

  /** Lúc tung gần nhất, để bot chờ các máy xóc xong. */
  private rolledAt = 0
  /** Lúc gần nhất có chuyện bất ngờ mà các máy phải diễn: bot chờ cho người chơi xem hết (CN-38). */
  private stagedAt = 0
  private filmMs = 0
  /** Xong ô bến xe thì hỏi có lên vòng sen không (CN-41). */
  private mayClimb = false

  /** Gọi sau mỗi lần ván đổi hay có người vào ra: tính lại nhịp cho việc kế tiếp của bot. */
  private armBot() {
    this.botTimer?.clear()
    this.botTimer = undefined
    if (!this.nextBotMove()) return
    this.botTimer = this.clock.setTimeout(
      () => this.runTimer(`timer:bot:${crypto.randomUUID()}`, () => this.playBot()),
      GameRoom.botMs + Math.max(0, Math.max(this.rolledAt, this.stagedAt) + GameRoom.botAfterRollMs - Date.now()),
    )
  }

  /** Chạy một việc qua đúng hàm xử lý lệnh của người chơi. Xét lại từ đầu: người vắng có thể vừa vào lại. */
  private playBot() {
    const next = this.nextBotMove()
    if (!next) return
    this.act(next.seat, next.move)
  }

  private act(seat: string, move: BotMove) {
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
        case 'skipBuild':
          return this.skipBuild(actor, { ...base, type: 'skipBuild' })
        case 'declineTakeOver':
          return this.declineTakeOver(actor, { ...base, type: 'declineTakeOver' })
        case 'pickCard':
          return this.pickCard(actor, { ...base, type: 'pickCard', index: move.index })
        case 'pointAt':
          return this.pointAt(actor, { ...base, type: 'pointAt', to: move.to })
        case 'rideTo':
          return this.rideTo(actor, { ...base, type: 'rideTo', tile: move.tile })
        case 'pickTile':
          return this.pickTile(actor, { ...base, type: 'pickTile', tile: move.tile })
        case 'steer':
          return this.steer(actor, { ...base, type: 'steer', steps: move.steps })
        case 'climb':
          return this.climb(actor, { ...base, type: 'climb', up: move.up })
        case 'offerTribute':
          return this.offerTribute(actor, { ...base, type: 'offerTribute', amount: move.amount })
        case 'goJail':
          return this.goJail(actor, { ...base, type: 'goJail' })
        case 'pickFestival':
          return this.pickFestival(actor, { ...base, type: 'pickFestival', tile: move.tile })
        case 'payDebt':
          return this.payDebt(actor, { ...base, type: 'payDebt', sales: move.sales })
      }
    }
    const result = run()
    if (!result.ok) console.error(`Không đánh thay được ${move.type} ở phòng ${this.roomId}: ${result.reason}`)
  }

  // ---------- Đồng hồ lượt (CN-28) ----------

  /** Việc đang chờ ai đó làm; rỗng là không tính giờ. Ván dừng, người tới lượt rớt mạng hay có bot thì đồng hồ nghỉ. */
  private clockKey(): string {
    const { phase, pause, turn, turnStep, round, players, lastCard } = this.state
    if (phase === 'order') return players.size < MIN_PLAYERS ? '' : `order:${this.orderRounds}:${this.contenders().join()}`
    // Cả bàn cùng chọn: giờ chạy chung, ai rớt mạng cũng không làm bàn phải chờ.
    if (phase === 'playing' && (turnStep === 'tribute' || turnStep === 'isle')) return pause.reason ? '' : `${turnStep}:${round}`
    const p = players.get(turn)
    if (phase !== 'playing' || pause.reason || !p?.connected || p.bot) return ''
    return `${round}:${turn}:${this.rolls}:${lastCard.seq}:${turnStep}`
  }

  /** Những người cả bàn đang chờ. */
  private awaited(): string[] {
    const { phase, turnStep, tribute, turn, players } = this.state
    if (phase === 'order') return this.contenders().filter((id) => players.get(id)?.orderRoll === 0)
    if (turnStep === 'isle') return [this.chooser()].filter(Boolean)
    return turnStep === 'tribute' ? tribute.seats.filter((id) => !tribute.chosen.includes(id)) : [turn]
  }

  /** Lượt đang chạy, để biết việc sau vẫn thuộc lượt đã hết giờ. */
  private turnKey() {
    return this.state.phase === 'order' ? 'order' : `${this.state.round}:${this.state.turn}`
  }

  /** Gọi trước mỗi lần phát state: việc mới thì đồng hồ mới, việc cũ thì chạy tiếp. */
  private armClock() {
    const c = this.turnClock
    const key = this.clockKey()
    const now = Date.now()
    if (key && key === c.key) {
      // Đang chờ trả lời giao dịch: đồng hồ của người đề nghị đứng lại (BR-CN28-03).
      if (this.state.trade.id) {
        if (c.left !== undefined) return
        c.left = Math.max(this.state.turnDeadline - now, GameRoom.idleTurnMs)
        c.timer?.clear()
        this.state.turnDeadline = 0
        return
      }
      if (c.left !== undefined) this.startClock(key, c.left)
      else if (this.state.phase === 'order' && this.overdue) this.startClock(key, this.allowance(now))
      return
    }
    c.timer?.clear()
    if (!key) {
      this.turnClock = { key }
      this.state.turnDeadline = 0
      return
    }
    this.startClock(key, this.allowance(now))
  }

  private allowance(now: number) {
    const overdue = this.overdue === this.turnKey()
    if (!overdue) this.overdue = ''
    if (this.state.turnStep === 'isle') return GameRoom.isleMs
    const film = this.filming()
    return thinkingMs({
      idle: this.awaited().every((id) => this.state.players.get(id)?.idle),
      overdue,
      rolledAgo: now - this.rolledAt,
      showMs: GameRoom.botAfterRollMs,
      pace: GameRoom.botMs,
      full: this.state.turnStep === 'tribute' ? Math.min(TRIBUTE_MS + RISE_MS + (sprayAt(this.state.round) > 0 ? SPRAY_FIRST_MS : 0), GameRoom.turnMs) : GameRoom.turnMs + film,
      short: GameRoom.idleTurnMs + film,
    })
  }

  /** Người mở vòng còn đang xem đảo chìm, đảo bay lên hay trứng nở: được thêm bao lâu. */
  private filming(): number {
    return this.stagedAt - Date.now() > GameRoom.botDragonMs ? this.filmMs : 0
  }

  private startClock(key: string, ms: number) {
    this.turnClock.timer?.clear()
    this.state.turnMs = ms
    this.state.turnDeadline = Date.now() + ms
    this.turnClock = { key, timer: this.clock.setTimeout(() => this.runTimer(`timer:turn:${crypto.randomUUID()}`, () => this.timeOut(key)), ms) }
  }

  /** Hết giờ: làm thay đúng một việc, theo cách an toàn như bot (BR-CN28-02). */
  private timeOut(key: string) {
    if (key !== this.clockKey() || key !== this.turnClock.key || this.state.trade.id) return
    const { phase, turn, turnStep, debt, players } = this.state
    if (turnStep === 'isle') return this.shapeIsle(randomIsle(GameRoom.random))
    if (turnStep === 'tribute') {
      // Góp phần đều, để mất mạng hay chậm tay không bị rồng quắp (BR-CN38-03).
      for (const seat of this.awaited()) this.offer(seat, tributeShare(this.state.round))
      this.state.stateVersion++
      this.revealTribute()
      return
    }
    this.overdue = this.turnKey()
    if (phase === 'order') {
      const [seat] = this.awaited()
      if (!seat) return
      players.get(seat)!.idle = true
      this.orderRoll({ sessionId: seat })
      return
    }
    const p = players.get(turn)!
    p.idle = true
    const move = botMove({ seat: turn, turn, step: turnStep as TurnStep, shortfall: debt.debtor === turn ? debt.amount - p.credits : 0, holdings: this.botHoldings(), round: this.state.round, rivals: this.rivals(turn), options: this.tileChoices(turn) })
    if (move) this.act(turn, debt.broke ? { type: 'payDebt', sales: [] } : move)
  }

  /** Người để hết giờ vừa bấm gì đó: trả lại đồng hồ đủ giờ cho họ. */
  private wake(seat: string): boolean {
    const p = this.state.players.get(seat)
    if (!p?.idle) return false
    p.idle = false
    if (this.state.phase === 'playing' && this.state.turn === seat && this.state.turnStep !== 'tribute' && this.state.turnStep !== 'isle') {
      this.overdue = ''
      this.turnClock.timer?.clear()
      this.turnClock = { key: '' }
    }
    return true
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
        newPlayer({ name: cleanName(options?.name), character: firstFree(taken) ?? '', connected: true }),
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
        this.removeSeat(seat)
        // Chủ phòng rời thì người kế lên thay; chủ phòng không ở trạng thái sẵn sàng (BR-CN20-M1).
        const host = this.state.players.get(this.host())
        if (host) host.ready = false
        this.state.stateVersion++
      } else if (this.state.phase === 'order') {
        // Đang chọn thứ tự: bỏ ghế để ván không treo, rồi kiểm lại điều kiện chốt.
        this.removeSeat(seat)
        if (this.state.players.size < MIN_PLAYERS) this.backToLobby()
        else this.settleOrder()
        this.state.stateVersion++
      } else {
        // Đang chơi: không tự phá sản khi đóng tab (BR-06); quá 90 giây thì ván tạm dừng chờ (CN-12).
        return this.applyChange(`leave:${client.sessionId}`, () => this.connectionLost(seat))
      }
      this.armClock()
      this.broadcastPatch()
    })
  }
}
