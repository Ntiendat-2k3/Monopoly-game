/** Tăng khi đổi hình dạng lệnh hoặc sự kiện công khai. */
export const PROTOCOL_VERSION = 16

/**
 * Lệnh trình duyệt gửi lên. Không bao giờ chứa kết quả xúc xắc hay số dư mới:
 * máy chủ tự tính (xem mục 3 thiết kế).
 */
export type CommandBase = {
  gameId: string
  /** Mã lệnh duy nhất, dùng chống xử lý hai lần. */
  commandId: string
  /** Phiên bản trạng thái mà người chơi đang nhìn thấy. */
  stateVersion: number
}

export type Command =
  | (CommandBase & { type: 'pickCharacter'; character: string })
  | (CommandBase & { type: 'setReady'; ready: boolean })
  | (CommandBase & { type: 'newGame' })
  | (CommandBase & { type: 'orderRoll' })
  | (CommandBase & { type: 'roll' })
  | (CommandBase & { type: 'buy' })
  | (CommandBase & { type: 'decline' })
  | (CommandBase & { type: 'bid'; auctionId: string; amount: number })
  | (CommandBase & { type: 'passBid'; auctionId: string })
  | (CommandBase & { type: 'build'; tile: number })
  | (CommandBase & { type: 'sellBuilding'; tile: number })
  | (CommandBase & { type: 'mortgage'; tile: number })
  | (CommandBase & { type: 'unmortgage'; tile: number })
  | (CommandBase & { type: 'payJail' })
  | (CommandBase & { type: 'useCard'; cardId: string })
  | (CommandBase & { type: 'proposeTrade'; to: string; give: TradeSideCommand; get: TradeSideCommand })
  | (CommandBase & { type: 'acceptTrade'; tradeId: string })
  | (CommandBase & { type: 'declineTrade'; tradeId: string })
  | (CommandBase & { type: 'cancelTrade'; tradeId: string })
  | (CommandBase & { type: 'endTurn' })
  | (CommandBase & { type: 'requestPause' })
  | (CommandBase & { type: 'requestRemove'; seat: string })
  | (CommandBase & { type: 'requestBot'; seat: string })
  | (CommandBase & { type: 'answerVote'; voteId: string; agree: boolean })
  | (CommandBase & { type: 'resume' })
  | (CommandBase & { type: 'surrender' })

/** Một bên của đề nghị giao dịch (CN-09): ô, CR, mã Thẻ thông hành. */
export type TradeSideCommand = { tiles: number[]; credits: number; cards: string[] }

export type CommandType = Command['type']

/** Tên phòng Colyseus cho một ván. */
export const ROOM_NAME = 'game'

/** Thông điệp server trả riêng cho người gửi lệnh. */
export type CommandResult = { commandId: string; ok: boolean; reason?: string; duplicate?: boolean }
export const COMMAND_RESULT = 'commandResult'

/**
 * Máy chủ gửi riêng cho một trang khi vào phòng: mã ghế của trang đó (CN-10).
 * Ván khôi phục sau khi máy chủ bật lại thì mã ghế khác mã phiên.
 * `reason` liên quan: `save-failed` (lệnh chưa lưu được, ván quay về bản đã lưu);
 * lỗi vào phòng `no-seat` (tài khoản không có ghế).
 */
export const SEAT = 'seat'
export type SeatMessage = { seat: string }

/**
 * Tuỳ chọn khi tạo hay vào phòng (CN-11). Token Supabase đi riêng qua `client.auth.token`;
 * chế độ thử (máy chủ không có SUPABASE_URL) dùng `name` làm tài khoản `dev:<name>`.
 */
export type JoinOptions = { name: string }

/**
 * Lý do bị từ chối khi vào phòng (CN-11):
 * - `auth-failed`: không xác minh được tài khoản (4401);
 * - `no-seat`: ván đã bắt đầu, tài khoản không có ghế (4404);
 * - `room-full`: phòng đã đủ 4 ghế (4410);
 * - `not-found`: không có phòng mang mã đó (lỗi của Colyseus).
 */
export type JoinError = 'auth-failed' | 'no-seat' | 'room-full' | 'not-found'
export const JOIN_ERROR_CODES: Record<Exclude<JoinError, 'not-found'>, number> = {
  'auth-failed': 4401,
  'no-seat': 4404,
  'room-full': 4410,
}

/** Mã đóng kết nối khi ghế đã sang kết nối khác của cùng tài khoản (CN-12); trang không tự nối lại. */
export const SEAT_MOVED_CODE = 4409

/** Đường HTTP: các ván chưa kết thúc mà tài khoản có ghế, ván có lệnh gần nhất trước (CN-11). */
export const MY_GAMES_PATH = '/games/mine'
export type MyGamesResponse = { games: { gameId: string; phase: Exclude<GamePhase, 'ended'> }[] }

/** Phòng chờ (CN-20), đang chọn người đi trước, đang chơi theo lượt, hay đã kết thúc (CN-08). */
export type GamePhase = 'lobby' | 'order' | 'playing' | 'ended'
/** Bước trong lượt: chờ tung, chờ quyết định mua, đang đấu giá, chờ Kết thúc lượt, hay đang trả nợ (CN-08). */
export type TurnStep = 'roll' | 'buy' | 'auction' | 'end' | 'debt'

/** Đấu giá đang chạy; `id` rỗng là không có. Giá kín không bao giờ nằm ở đây (BR-07). */
export type AuctionSnapshot = {
  id: string
  tile: number
  /** 1, hoặc 2 khi nhóm bằng giá đấu lại */
  round: number
  /** Hết giờ, mili giây kể từ 1970 theo giờ máy chủ */
  deadline: number
  bidders: string[]
  /** Những người đã gửi giá hoặc bỏ qua trong vòng này */
  submitted: string[]
  /** Thứ tự ưu tiên khi hoà ở vòng 2, công bố từ vòng 1 */
  priority: string[]
}

/** Kết quả đấu giá gần nhất; `tile` -1 là chưa có, `winner` rỗng là không ai trả giá. */
export type AuctionResultSnapshot = {
  tile: number
  winner: string
  price: number
  /** Giá của từng người, công bố sau khi chốt; 0 là bỏ qua */
  bids: Record<string, number>
}

/** Lần thu thuê gần nhất (CN-04); `tile` -1 là chưa có. `rent - paid` là phần thiếu bỏ qua (BR-CN04-04). */
export type RentSnapshot = {
  tile: number
  payer: string
  owner: string
  /** Số phải trả */
  rent: number
  /** Số đã trả; nhỏ hơn `rent` khi người đứng không đủ CR */
  paid: number
  /** Chủ đủ khu nên thuê gấp đôi */
  doubled: boolean
  /** Cấp lô lúc thu (0 với phà và lô trống) */
  level: number
  /** Số phà của chủ (0 với lô) */
  ferries: number
  /** Thu từ vòng 30 nên gấp đôi (CN-24) */
  late: boolean
}

/** Kho chung còn lại (CN-05). */
export type BankSnapshot = { houses: number; hotels: number }

/** Lần vào hay ra Mất tín hiệu gần nhất (CN-06); `player` rỗng là chưa có. `fee − paid` là phần thiếu. */
export type SignalSnapshot = {
  player: string
  reason: 'transfer' | 'triple-double' | 'paid' | 'card' | 'double' | 'failed' | 'forced'
  /** Số lần đã thử sau sự kiện này (0–2) */
  tries: number
  paid: number
  fee: number
}

/** Lá vừa rút (CN-07); `player` rỗng là chưa có. `amount` là CR lá trả hay đòi, `paid` là CR đã trả. */
export type CardSnapshot = { player: string; card: string; amount: number; paid: number }

/** Phí hạ tầng vừa trả (CN-07); `player` rỗng là chưa có. `fee − paid` là phần thiếu. */
export type FeeSnapshot = { player: string; fee: number; paid: number }

/** Nợ đang chờ (CN-08); `debtor` rỗng là không nợ, `creditor` rỗng là ngân hàng. */
export type DebtSnapshot = { debtor: string; creditor: string; amount: number; reason: '' | 'rent' | 'fee' | 'card' | 'signal' }

/**
 * Lần bị loại gần nhất (CN-08); `player` rỗng là chưa có, `creditor` rỗng là ngân hàng.
 * `reason` rỗng là phá sản, `surrender` là bỏ cuộc, `removed` là được cho rời ván khi vắng (CN-12).
 */
export type BankruptSnapshot = { player: string; creditor: string; reason: '' | 'surrender' | 'removed' }

/**
 * Tạm dừng (CN-12); `reason` rỗng là đang chạy, `absent` là chờ người vắng, `saved` là cả nhóm lưu và tạm dừng.
 * `auctionLeft`, `tradeLeft`: mili giây còn lại của đấu giá, giao dịch lúc dừng.
 */
export type PauseSnapshot = { reason: '' | 'absent' | 'saved'; auctionLeft: number; tradeLeft: number }

/** Phiếu đang mở (CN-12); `id` rỗng là không có. `target` là ghế được đề nghị cho rời ván, hay cho bot đánh thay (CN-13). */
export type VoteSnapshot = { id: string; kind: '' | 'pause' | 'remove' | 'bot'; by: string; target: string; agreed: string[] }

/** Vì sao có dòng nhật ký (CN-15). `transfer`, `triple-double`: quân bị đưa vào ô 09, 0 CR. */
export type LogReason =
  | 'salary'
  | 'buy'
  | 'auction'
  | 'rent'
  | 'fee'
  | 'card'
  | 'signal'
  | 'build'
  | 'sell'
  | 'mortgage'
  | 'unmortgage'
  | 'trade'
  | 'bankrupt'
  | 'surrender'
  | 'removed'
  | 'transfer'
  | 'triple-double'

/**
 * Một khoản tiền từ `from` sang `to` (CN-15, BR-08); rỗng là ngân hàng. `tile` -1 là không gắn ô.
 * `seq` tăng dần trong ván.
 */
export type LogEntry = { seq: number; from: string; to: string; amount: number; reason: LogReason; tile: number }

/** Đề nghị giao dịch đang chờ (CN-09); `id` rỗng là không có. `deadline` là mốc ms của máy chủ. */
export type TradeSnapshot = {
  id: string
  from: string
  to: string
  giveTiles: number[]
  giveCredits: number
  giveCards: string[]
  getTiles: number[]
  getCredits: number
  getCards: string[]
  deadline: number
}

/** Đề nghị giao dịch gần nhất đã đóng (CN-09); `result` rỗng là chưa có. */
export type LastTradeSnapshot = {
  id: string
  from: string
  to: string
  result: '' | 'accepted' | 'declined' | 'cancelled' | 'expired' | 'invalid'
}

/** Ảnh chụp trạng thái công khai (dạng JSON của GameState trên server). */
export type PlayerSnapshot = {
  name: string
  /** Nhân vật đang giữ, không trùng ghế khác (CN-20): `kinh`, `muc`, `song`, `lua`. */
  character: string
  /** Đã bấm Sẵn sàng ở phòng chờ (CN-20). */
  ready: boolean
  position: number
  credits: number
  connected: boolean
  /** Tổng lần tung chọn thứ tự; 0 là chưa tung. */
  orderRoll: number
  /** Đang bằng tổng cao nhất, phải tung chọn thứ tự lại. */
  mustReroll: boolean
  /** Số lần ra đôi liên tiếp trong lượt hiện tại. */
  doubles: number
  /** Đang ở trạng thái Mất tín hiệu (ô 09). */
  signalLost: boolean
  /** Số lần đã thử tung tìm đôi khi Mất tín hiệu (0–2). */
  signalTries: number
  /** Mã các lá đang giữ (Thẻ thông hành), CN-07. */
  cards: string[]
  /** Đã phá sản, ra khỏi thứ tự lượt (CN-08). */
  bankrupt: boolean
  /** Mất kết nối quá 90 giây khi đang chơi, ván chờ người này (CN-12). */
  absent: boolean
  /** Bot đang đánh thay người vắng này; vào lại là tắt (CN-13). */
  bot: boolean
}
export type GameSnapshot = {
  protocolVersion: number
  stateVersion: number
  phase: GamePhase
  turn: string
  turnStep: TurnStep
  /** Vòng đang chơi, từ 1; 0 là chưa vào ván (CN-24). */
  round: number
  /** sessionId theo thứ tự lượt, có khi phase là 'playing'. */
  order: string[]
  lastRoll: number[]
  /** Mã ô → sessionId của chủ */
  owners: Record<string, string>
  auction: AuctionSnapshot
  lastAuction: AuctionResultSnapshot
  lastRent: RentSnapshot
  /** Mã ô → cấp 1–5 (5 là khách sạn); thiếu khoá là cấp 0 */
  levels: Record<string, number>
  bank: BankSnapshot
  lastSignal: SignalSnapshot
  lastCard: CardSnapshot
  lastFee: FeeSnapshot
  /** Mã ô → đang thế chấp (CN-08) */
  mortgaged: Record<string, boolean>
  debt: DebtSnapshot
  lastBankrupt: BankruptSnapshot
  trade: TradeSnapshot
  lastTrade: LastTradeSnapshot
  pause: PauseSnapshot
  vote: VoteSnapshot
  /** Nhật ký, dòng mới nhất ở cuối, tối đa 100 dòng (CN-15) */
  log: LogEntry[]
  /** sessionId người thắng khi phase là 'ended'; rỗng là chưa có. */
  winner: string
  players: Record<string, PlayerSnapshot>
}
