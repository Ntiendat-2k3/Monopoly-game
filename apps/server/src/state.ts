import { ArraySchema, MapSchema, schema, t, type SchemaType } from '@colyseus/schema'
import { NO_THIEF, type Isle } from '@benden/rules'
import { PROTOCOL_VERSION, type GamePhase, type TurnStep } from '@benden/protocol'

/**
 * State công khai của một ván (schema Colyseus), đồng bộ cho mọi trình duyệt.
 * Phần chỉ máy chủ giữ (bộ thẻ) nằm ở GameRoom và trong bản lưu (save.ts).
 */

export const PlayerState = schema(
  {
    name: t.string(),
    character: t.string(),
    picked: t.boolean(),
    ready: t.boolean(),
    position: t.uint8(),
    credits: t.int32(),
    connected: t.boolean(),
    orderRoll: t.uint8(),
    mustReroll: t.boolean(),
    doubles: t.uint8(),
    signalLost: t.boolean(),
    signalTries: t.uint8(),
    cards: t.array('string'),
    /** Đang giữ Vảy Rồng (CN-39). */
    scale: t.boolean(),
    /** Đảo bay (CN-41) */
    half: t.boolean(),
    pardon: t.boolean(),
    rainbow: t.boolean(),
    ringFrom: t.int8(),
    ringLeft: t.uint8(),
    bankrupt: t.boolean(),
    absent: t.boolean(),
    bot: t.boolean(),
    /** Vừa để hết giờ (CN-28). */
    idle: t.boolean(),
    /** Số liệu cả ván cho màn kết thúc (CN-28). */
    rentIn: t.uint32(),
    rentOut: t.uint32(),
    jailed: t.uint16(),
    built: t.uint16(),
    taken: t.uint16(),
    lent: t.uint32(),
    borrowed: t.uint32(),
    kind: t.uint32(),
    haggled: t.uint16(),
    given: t.uint32(),
    busted: t.uint16(),
    /** Làm ma (CN-40) */
    haunt: t.int8(),
    hauntRound: t.uint16(),
    scares: t.uint16(),
    place: t.uint8(),
    outRound: t.uint16(),
    outBy: t.string(),
  },
  'PlayerState',
)
export type PlayerState = SchemaType<typeof PlayerState>

export const NO_TALLY = { rentIn: 0, rentOut: 0, jailed: 0, built: 0, taken: 0, lent: 0, borrowed: 0, kind: 0, haggled: 0, given: 0, busted: 0, haunt: -1, hauntRound: 0, scares: 0, scale: false, half: false, pardon: false, rainbow: false, ringFrom: -1, ringLeft: 0, place: 0, outRound: 0, outBy: '' as const }

/** Lần thu thuê gần nhất (CN-04); `tile` -1 là chưa có. */
export const RentState = schema(
  {
    tile: t.int16(),
    payer: t.string(),
    owner: t.string(),
    rent: t.uint32(),
    paid: t.uint32(),
    doubled: t.boolean(),
    festival: t.boolean(),
    stations: t.uint8(),
    utilities: t.uint8(),
    level: t.uint8(),
    late: t.boolean(),
    cut: t.string(),
  },
  'RentState',
)
export type RentState = SchemaType<typeof RentState>

/** Lần vào hay ra Mất tín hiệu gần nhất (CN-06); `player` rỗng là chưa có. */
export const SignalState = schema(
  { player: t.string(), reason: t.string(), tries: t.uint8(), paid: t.uint32(), fee: t.uint32() },
  'SignalState',
)
export type SignalState = SchemaType<typeof SignalState>

/** Lá vừa rút (CN-07); `player` rỗng là chưa có. */
export const CardState = schema(
  {
    seq: t.uint32(),
    player: t.string(),
    card: t.string(),
    amount: t.uint32(),
    paid: t.uint32(),
    offer: t.array('string'),
    index: t.uint8(),
    tile: t.int16(),
    /** Người bị chỉ mặt (CN-36); rỗng là chưa chọn hay lá không cần */
    target: t.string(),
  },
  'CardState',
)
export type CardState = SchemaType<typeof CardState>

/** Lần lì xì gần nhất (CN-36); `from` rỗng là chưa có. */
export const GiftState = schema({ seq: t.uint32(), from: t.string(), to: t.string(), amount: t.uint16(), line: t.uint8() }, 'GiftState')
export type GiftState = SchemaType<typeof GiftState>

/** Phạt Nguội hay Mùa Cưới vừa trả (CN-07); `player` rỗng là chưa có. */
export const FeeState = schema({ player: t.string(), fee: t.uint32(), paid: t.uint32() }, 'FeeState')
export type FeeState = SchemaType<typeof FeeState>

/** Nợ đang chờ (CN-08); `debtor` rỗng là không nợ, `creditor` rỗng là ngân hàng. */
export const DebtState = schema(
  { debtor: t.string(), creditor: t.string(), amount: t.uint32(), reason: t.string(), loan: t.string(), begged: t.boolean(), broke: t.boolean() },
  'DebtState',
)
export type DebtState = SchemaType<typeof DebtState>

/** Lần phá sản gần nhất (CN-08); `creditor` rỗng là ngân hàng. */
export const BankruptState = schema({ player: t.string(), creditor: t.string(), reason: t.string() }, 'BankruptState')
export type BankruptState = SchemaType<typeof BankruptState>

/** Đề nghị giao dịch đang chờ (CN-09); `id` rỗng là không có. */
export const TradeState = schema(
  {
    id: t.string(),
    from: t.string(),
    to: t.string(),
    giveTiles: t.array('uint8'),
    giveCredits: t.uint32(),
    giveCards: t.array('string'),
    givePrices: t.array('uint32'),
    getTiles: t.array('uint8'),
    getCredits: t.uint32(),
    getCards: t.array('string'),
    getPrices: t.array('uint32'),
    counters: t.uint8(),
    deadline: t.float64(),
    kind: t.string(),
    borrower: t.string(),
    amount: t.uint32(),
    rate: t.uint8(),
    term: t.uint8(),
    tile: t.int16(),
    loan: t.string(),
  },
  'TradeState',
)
export type TradeState = SchemaType<typeof TradeState>

/** Đề nghị gần nhất đã đóng (CN-09); `result` rỗng là chưa có. */
export const LastTradeState = schema({ id: t.string(), from: t.string(), to: t.string(), result: t.string(), kind: t.string() }, 'LastTradeState')
export type LastTradeState = SchemaType<typeof LastTradeState>

/** Khoản đang vay (CN-35); `lender` rỗng là ngân hàng, `tile` -1 là không có ô làm tin. */
export const LoanState = schema(
  { id: t.string(), lender: t.string(), borrower: t.string(), amount: t.uint32(), due: t.uint16(), tile: t.int16(), extended: t.boolean() },
  'LoanState',
)
export type LoanState = SchemaType<typeof LoanState>

/** Tạm dừng (CN-12); `reason` rỗng là đang chạy. */
export const PauseState = schema({ reason: t.string(), tradeLeft: t.uint32() }, 'PauseState')
export type PauseState = SchemaType<typeof PauseState>

/** Phiếu đang mở (CN-12); `id` rỗng là không có. */
export const VoteState = schema(
  { id: t.string(), kind: t.string(), by: t.string(), target: t.string(), agreed: t.array('string') },
  'VoteState',
)
export type VoteState = SchemaType<typeof VoteState>

/** Một dòng nhật ký (CN-15); `from`, `to` rỗng là ngân hàng, `tile` -1 là không gắn ô. */
export const LogState = schema(
  { seq: t.uint32(), from: t.string(), to: t.string(), amount: t.uint32(), reason: t.string(), tile: t.int16() },
  'LogState',
)
export type LogState = SchemaType<typeof LogState>

/** Chuyện bất ngờ trong ván (CN-38). */
export const ThiefState = schema({ tile: t.int16(), bag: t.uint32(), back: t.uint16() }, 'ThiefState')
export const TributeState = schema({ seats: t.array('string'), chosen: t.array('string') }, 'TributeState')
export const LastTributeState = schema(
  { seq: t.uint32(), need: t.uint32(), total: t.uint32(), victim: t.string(), seats: t.array('string'), gave: t.array('uint32') },
  'LastTributeState',
)
export const LuckState = schema({ seq: t.uint32(), kind: t.string(), player: t.string(), item: t.string(), tile: t.int8() }, 'LuckState')
/** Lần ma hù gần nhất (CN-40); `seq` 0 là chưa có. */
export const ScareState = schema({ seq: t.uint32(), ghost: t.string(), victim: t.string(), to: t.string(), amount: t.uint8(), tile: t.int8() }, 'ScareState')

/** Đảo bay (CN-41). */
export const SkyState = schema(
  { cracks: t.uint8(), hatched: t.uint16(), side: t.int8(), home: t.int16(), eclipse: t.uint16(), last: t.int16(), locks: t.map('uint16') },
  'SkyState',
)

export const GameState = schema(
  {
    protocolVersion: t.uint16(),
    stateVersion: t.uint32(),
    phase: t.string(),
    turn: t.string(),
    turnStep: t.string(),
    /** Đồng hồ của việc đang chờ (CN-28); 0 là không tính giờ. */
    turnDeadline: t.float64(),
    turnMs: t.uint32(),
    round: t.uint16(),
    order: t.array('string'),
    lastRoll: t.array('uint8'),
    players: t.map(PlayerState),
    owners: t.map('string'),
    lastRent: t.ref(RentState),
    /** Mã ô → cấp 1–5; thiếu khoá là cấp 0 (CN-05). */
    levels: t.map('uint8'),
    /** Ô đang có hội chợ, -1 là chưa có (CN-26). */
    festival: t.int16(),
    /** Hình của đảo: nguyên, vỡ bốn (CN-39), bay trên trời (CN-41). */
    isle: t.string(),
    sky: t.ref(SkyState),
    /** Mảnh đảo đang ngập, -1 là không (CN-39). */
    flood: t.int8(),
    thief: t.ref(ThiefState),
    /** Ô có vali dạt vào, cạnh bão sắp vào; -1 là không (CN-38). */
    drift: t.int16(),
    storm: t.int8(),
    tribute: t.ref(TributeState),
    lastTribute: t.ref(LastTributeState),
    lastLuck: t.ref(LuckState),
    lastScare: t.ref(ScareState),
    /** Vì sao bị cai ngục bắt (CN-06); rỗng là không. */
    arrest: t.string(),
    lastSignal: t.ref(SignalState),
    lastCard: t.ref(CardState),
    lastGift: t.ref(GiftState),
    lastFee: t.ref(FeeState),
    debt: t.ref(DebtState),
    lastBankrupt: t.ref(BankruptState),
    winner: t.string(),
    trade: t.ref(TradeState),
    lastTrade: t.ref(LastTradeState),
    loans: t.array(LoanState),
    pause: t.ref(PauseState),
    vote: t.ref(VoteState),
    log: t.array(LogState),
  },
  'GameState',
)
export type GameState = SchemaType<typeof GameState>

/** Việc còn lại sau khi trả xong nợ: xong ô, xử lý ô vừa đứng (CN-08), hay vào lượt sau khi trả khoản vay tới hạn (CN-35). */
export type AfterDebt = 'finish' | { tile: number } | { loan: string }

/** State lúc mở phòng: phòng chờ, chưa có ghế (CN-20). */
export function newGameState(): GameState {
  return new GameState({
    protocolVersion: PROTOCOL_VERSION,
    stateVersion: 0,
    phase: 'lobby' satisfies GamePhase,
    turn: '',
    turnStep: 'roll' satisfies TurnStep,
    turnDeadline: 0,
    turnMs: 0,
    round: 0,
    order: new ArraySchema<string>(),
    players: new MapSchema<PlayerState>(),
    owners: new MapSchema<string>(),
    lastRent: new RentState({ tile: -1, payer: '', owner: '', rent: 0, paid: 0, doubled: false, festival: false, stations: 0, utilities: 0, level: 0, late: false, cut: '' }),
    levels: new MapSchema<number>(),
    festival: -1,
    isle: '' satisfies Isle,
    sky: new SkyState({ cracks: 0, hatched: 0, side: 0, home: -1, eclipse: 0, last: -1, locks: new MapSchema<number>() }),
    flood: -1,
    thief: new ThiefState({ ...NO_THIEF }),
    drift: -1,
    storm: -1,
    tribute: new TributeState(),
    lastTribute: new LastTributeState({ seq: 0, need: 0, total: 0, victim: '' }),
    lastLuck: new LuckState({ seq: 0, kind: '', player: '', item: '', tile: -1 }),
    lastScare: new ScareState({ seq: 0, ghost: '', victim: '', to: '', amount: 0, tile: -1 }),
    arrest: '',
    lastSignal: new SignalState({ player: '', reason: '', tries: 0, paid: 0, fee: 0 }),
    lastCard: new CardState({ seq: 0, player: '', card: '', amount: 0, paid: 0, index: 0, tile: -1, target: '' }),
    lastGift: new GiftState({ seq: 0, from: '', to: '', amount: 0, line: 0 }),
    lastFee: new FeeState({ player: '', fee: 0, paid: 0 }),
    debt: new DebtState({ debtor: '', creditor: '', amount: 0, reason: '', loan: '', begged: false, broke: false }),
    lastBankrupt: new BankruptState({ player: '', creditor: '', reason: '' }),
    winner: '',
    trade: new TradeState({ id: '', from: '', to: '', giveCredits: 0, getCredits: 0, counters: 0, deadline: 0, kind: '', borrower: '', amount: 0, rate: 0, term: 0, tile: -1, loan: '' }),
    lastTrade: new LastTradeState({ id: '', from: '', to: '', result: '', kind: '' }),
    pause: new PauseState({ reason: '', tradeLeft: 0 }),
    vote: new VoteState({ id: '', kind: '', by: '', target: '' }),
  })
}
