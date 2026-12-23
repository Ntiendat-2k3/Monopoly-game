import { ArraySchema, MapSchema, schema, t, type SchemaType } from '@colyseus/schema'
import { BANK_HOTELS, BANK_HOUSES } from '@benden/rules'
import { PROTOCOL_VERSION, type GamePhase, type TurnStep } from '@benden/protocol'

/**
 * State công khai của một ván (schema Colyseus), đồng bộ cho mọi trình duyệt.
 * Phần chỉ máy chủ giữ (bộ thẻ, giá kín) nằm ở GameRoom và trong bản lưu (save.ts).
 */

export const PlayerState = schema(
  {
    name: t.string(),
    character: t.string(),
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
    bankrupt: t.boolean(),
    absent: t.boolean(),
    bot: t.boolean(),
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
    late: t.boolean(),
  },
  'RentState',
)
export type RentState = SchemaType<typeof RentState>

/** Kho chung còn lại (CN-05). */
export const BankState = schema({ houses: t.uint8(), hotels: t.uint8() }, 'BankState')
export type BankState = SchemaType<typeof BankState>

/** Lần vào hay ra Mất tín hiệu gần nhất (CN-06); `player` rỗng là chưa có. */
export const SignalState = schema(
  { player: t.string(), reason: t.string(), tries: t.uint8(), paid: t.uint32(), fee: t.uint32() },
  'SignalState',
)
export type SignalState = SchemaType<typeof SignalState>

/** Lá vừa rút (CN-07); `player` rỗng là chưa có. */
export const CardState = schema(
  { player: t.string(), card: t.string(), amount: t.uint32(), paid: t.uint32() },
  'CardState',
)
export type CardState = SchemaType<typeof CardState>

/** Phí hạ tầng vừa trả (CN-07); `player` rỗng là chưa có. */
export const FeeState = schema({ player: t.string(), fee: t.uint32(), paid: t.uint32() }, 'FeeState')
export type FeeState = SchemaType<typeof FeeState>

/** Nợ đang chờ (CN-08); `debtor` rỗng là không nợ, `creditor` rỗng là ngân hàng. */
export const DebtState = schema(
  { debtor: t.string(), creditor: t.string(), amount: t.uint32(), reason: t.string() },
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
    getTiles: t.array('uint8'),
    getCredits: t.uint32(),
    getCards: t.array('string'),
    deadline: t.float64(),
  },
  'TradeState',
)
export type TradeState = SchemaType<typeof TradeState>

/** Đề nghị gần nhất đã đóng (CN-09); `result` rỗng là chưa có. */
export const LastTradeState = schema({ id: t.string(), from: t.string(), to: t.string(), result: t.string() }, 'LastTradeState')
export type LastTradeState = SchemaType<typeof LastTradeState>

/** Tạm dừng (CN-12); `reason` rỗng là đang chạy. */
export const PauseState = schema({ reason: t.string(), auctionLeft: t.uint32(), tradeLeft: t.uint32() }, 'PauseState')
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

export const GameState = schema(
  {
    protocolVersion: t.uint16(),
    stateVersion: t.uint32(),
    phase: t.string(),
    turn: t.string(),
    turnStep: t.string(),
    round: t.uint16(),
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
    lastSignal: t.ref(SignalState),
    lastCard: t.ref(CardState),
    lastFee: t.ref(FeeState),
    mortgaged: t.map('boolean'),
    debt: t.ref(DebtState),
    lastBankrupt: t.ref(BankruptState),
    winner: t.string(),
    trade: t.ref(TradeState),
    lastTrade: t.ref(LastTradeState),
    pause: t.ref(PauseState),
    vote: t.ref(VoteState),
    log: t.array(LogState),
  },
  'GameState',
)
export type GameState = SchemaType<typeof GameState>

/** Việc còn lại sau khi trả xong nợ: xong ô, hay xử lý ô vừa đứng (CN-08). */
export type AfterDebt = 'finish' | { tile: number }

/** State lúc mở phòng: phòng chờ, chưa có ghế (CN-20). */
export function newGameState(): GameState {
  return new GameState({
    protocolVersion: PROTOCOL_VERSION,
    stateVersion: 0,
    phase: 'lobby' satisfies GamePhase,
    turn: '',
    turnStep: 'roll' satisfies TurnStep,
    round: 0,
    order: new ArraySchema<string>(),
    players: new MapSchema<PlayerState>(),
    owners: new MapSchema<string>(),
    auction: new AuctionState({ id: '', tile: 0, round: 0, deadline: 0 }),
    lastAuction: new AuctionResultState({ tile: -1, winner: '', price: 0 }),
    lastRent: new RentState({ tile: -1, payer: '', owner: '', rent: 0, paid: 0, doubled: false, ferries: 0, level: 0, late: false }),
    levels: new MapSchema<number>(),
    bank: new BankState({ houses: BANK_HOUSES, hotels: BANK_HOTELS }),
    lastSignal: new SignalState({ player: '', reason: '', tries: 0, paid: 0, fee: 0 }),
    lastCard: new CardState({ player: '', card: '', amount: 0, paid: 0 }),
    lastFee: new FeeState({ player: '', fee: 0, paid: 0 }),
    mortgaged: new MapSchema<boolean>(),
    debt: new DebtState({ debtor: '', creditor: '', amount: 0, reason: '' }),
    lastBankrupt: new BankruptState({ player: '', creditor: '', reason: '' }),
    winner: '',
    trade: new TradeState({ id: '', from: '', to: '', giveCredits: 0, getCredits: 0, deadline: 0 }),
    lastTrade: new LastTradeState({ id: '', from: '', to: '', result: '' }),
    pause: new PauseState({ reason: '', auctionLeft: 0, tradeLeft: 0 }),
    vote: new VoteState({ id: '', kind: '', by: '', target: '' }),
  })
}
