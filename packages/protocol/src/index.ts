/** Tăng khi đổi hình dạng lệnh hoặc sự kiện công khai. */
export const PROTOCOL_VERSION = 34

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
  | (CommandBase & { type: 'startGame' })
  | (CommandBase & { type: 'newGame' })
  | (CommandBase & { type: 'orderRoll' })
  | (CommandBase & { type: 'roll' })
  | (CommandBase & { type: 'buy'; build: 0 | 1 })
  | (CommandBase & { type: 'decline' })
  | (CommandBase & { type: 'build'; tile: number; levels: 1 | 2 })
  | (CommandBase & { type: 'skipBuild' })
  | (CommandBase & { type: 'takeOver' })
  | (CommandBase & { type: 'declineTakeOver' })
  | (CommandBase & { type: 'pickFestival'; tile: number })
  | (CommandBase & { type: 'pickCard'; index: number })
  | (CommandBase & { type: 'pointAt'; to: string })
  | (CommandBase & { type: 'rideTo'; tile: number })
  | (CommandBase & { type: 'pickIsle'; isle: 'broken' | 'sky' | 'tet' })
  | (CommandBase & { type: 'pickTile'; tile: number })
  | (CommandBase & { type: 'steer'; steps: number })
  | (CommandBase & { type: 'climb'; up: boolean })
  | (CommandBase & { type: 'giveGift'; to: string; amount: number; line: number })
  | (CommandBase & { type: 'offerTribute'; amount: number })
  | (CommandBase & { type: 'haunt'; tile: number })
  | (CommandBase & { type: 'goJail' })
  | (CommandBase & { type: 'refuseJail' })
  | (CommandBase & { type: 'payDebt'; sales: SaleCommand[] })
  | (CommandBase & { type: 'payJail' })
  | (CommandBase & { type: 'useCard'; cardId: string })
  | (CommandBase & { type: 'proposeTrade'; to: string; give: TradeSideCommand; get: TradeSideCommand })
  | (CommandBase & { type: 'acceptTrade'; tradeId: string; how?: RentMercy })
  | (CommandBase & { type: 'declineTrade'; tradeId: string })
  | (CommandBase & { type: 'cancelTrade'; tradeId: string })
  | (CommandBase & { type: 'counterTrade'; tradeId: string; give: TradeSideCommand; get: TradeSideCommand })
  | (CommandBase & { type: 'askLoan'; to: string } & LoanTermsCommand)
  | (CommandBase & { type: 'counterLoan'; tradeId: string } & LoanTermsCommand)
  | (CommandBase & { type: 'repayLoan'; loanId: string })
  | (CommandBase & { type: 'askExtend'; loanId: string })
  | (CommandBase & { type: 'begRent' })
  | (CommandBase & { type: 'endTurn' })
  | (CommandBase & { type: 'requestPause' })
  | (CommandBase & { type: 'requestRemove'; seat: string })
  | (CommandBase & { type: 'requestBot'; seat: string })
  | (CommandBase & { type: 'answerVote'; voteId: string; agree: boolean })
  | (CommandBase & { type: 'resume' })
  | (CommandBase & { type: 'surrender' })
  | (CommandBase & { type: 'say'; line: number })

/** Bán ở một ô để trả nợ (CN-08): số cấp nhà, và cả đất hay không. */
export type SaleCommand = { tile: number; levels: number; land: boolean }

/** Một bên của đề nghị giao dịch (CN-09): ô, CR, mã Thẻ thông hành; `prices` là giá từng ô, xếp theo `tiles` (CN-34). */
export type TradeSideCommand = { tiles: number[]; credits: number; cards: string[]; prices?: number[] }

/** Điều kiện vay (CN-35): số tiền, lãi %, hạn bao nhiêu vòng, ô làm tin (-1 là không). `to` rỗng là ngân hàng. */
export type LoanTermsCommand = { amount: number; rate: number; term: number; tile: number }
/** Chủ nhà nương tay với người năn nỉ: lấy nửa tiền, hay cho ghi nợ. */
export type RentMercy = 'half' | 'owe'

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
 * Câu trêu nhau có sẵn (CN-28). Lệnh `say` gửi số thứ tự câu; máy chủ phát cho cả phòng, không lưu, không đổi ván,
 * không trả `commandResult`. Chữ của câu nằm ở trang web.
 */
export const SAID = 'said'
export const SAY_LINES = 8
export type SaidMessage = { seat: string; line: number }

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
export type JoinError = 'auth-failed' | 'no-seat' | 'room-full' | 'not-found' | 'too-many'
export const JOIN_ERROR_CODES: Record<Exclude<JoinError, 'not-found'>, number> = {
  'auth-failed': 4401,
  'no-seat': 4404,
  'room-full': 4410,
  // Gọi dồn dập từ một địa chỉ (CN-21); cũng là mã HTTP.
  'too-many': 429,
}

/** Mã đóng kết nối khi ghế đã sang kết nối khác của cùng tài khoản (CN-12); trang không tự nối lại. */
export const SEAT_MOVED_CODE = 4409

/** Đường HTTP: các ván chưa kết thúc mà tài khoản có ghế, ván có lệnh gần nhất trước (CN-11). */
export const MY_GAMES_PATH = '/games/mine'
export type MyGamesResponse = { games: { gameId: string; phase: Exclude<GamePhase, 'ended'> }[] }

/** Phòng chờ (CN-20), đang chọn người đi trước, đang chơi theo lượt, hay đã kết thúc (CN-08). */
export type GamePhase = 'lobby' | 'order' | 'playing' | 'ended'
/**
 * Bước trong lượt: chờ tung, mua ô vô chủ, xây ở ô của mình (CN-05), mua lại ô vừa trả thuê (CN-27),
 * chọn chỗ mở hội chợ (CN-26), chọn một trong 4 lá úp (CN-07), cai ngục chờ đưa ra ô 10 (CN-06), chờ Kết thúc lượt, đang trả nợ (CN-08),
 * rồng đòi cống, cả bàn cùng chọn (CN-38); ở ô khe thì chọn người để thổi lùi, để đổi chỗ, chọn ô để cưỡi rồng tới (CN-39).
 * CN-41: `isle`: cả bàn chờ chủ phòng chọn kiểu đảo; `steer`: tự chọn đi mấy ô; `lock`: chọn ô để khóa; `comet`: chọn người kéo về nhà mình;
 * `ladder`: chọn bến để xuống; `climb`: đứng ở bến, lên vòng sen hay không.
 */
export type TurnStep = 'roll' | 'buy' | 'build' | 'takeover' | 'festival' | 'card' | 'point' | 'blow' | 'swap' | 'ride' | 'arrest' | 'end' | 'debt' | 'tribute' | 'isle' | 'steer' | 'lock' | 'comet' | 'ladder' | 'climb'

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
  /** Cấp lô lúc thu (0 với đất trống, bến xe, công ty) */
  level: number
  /** Số bến xe, số công ty của chủ; 0 nếu ô không phải loại đó */
  stations: number
  utilities: number
  /** Đang có hội chợ nên gấp đôi (CN-26) */
  festival: boolean
  /** Thuê đã tăng theo vòng (CN-24) */
  late: boolean
  /** Vì sao được giảm: ô ngập nước (CN-39), hay trên đảo bay (CN-41); rỗng là không giảm. `rent` là số sau khi giảm. */
  cut: '' | 'flood' | 'perch' | 'lock' | 'eclipse' | 'bless' | 'card'
}

/** Vì sao bị đưa ra ô 10: đứng ô Bị Tóm, ra đôi lần thứ ba, rút thẻ (CN-06). */
export type ArrestReason = 'transfer' | 'triple-double' | 'lost-card'

/** Lần vào hay ra Mất tín hiệu gần nhất (CN-06); `player` rỗng là chưa có. `fee − paid` là phần thiếu. */
export type SignalSnapshot = {
  player: string
  /** `transfer`, `triple-double`, `lost-card`: vừa bị đưa ra Đảo Mất Sóng */
  reason: 'transfer' | 'triple-double' | 'lost-card' | 'paid' | 'card' | 'double' | 'failed' | 'forced'
  /** Số lần đã thử sau sự kiện này (0–2) */
  tries: number
  paid: number
  fee: number
}

/**
 * Lá vừa rút (CN-07); `player` rỗng là chưa có. `amount` là CR lá trả hay đòi, `paid` là CR đã trả.
 * `seq` là phiên bản ván lúc rút; `offer` là các lá đã úp, `index` là chỗ của lá được chọn; `tile` là ô được tới, thêm hay mất nhà, -1 là không có.
 */
export type CardSnapshot = { seq: number; player: string; card: string; amount: number; paid: number; offer: string[]; index: number; tile: number; target: string }
/** Lần lì xì gần nhất (CN-36); `from` rỗng là chưa có, `line` là số thứ tự câu gửi kèm. */
export type GiftSnapshot = { seq: number; from: string; to: string; amount: number; line: number }

/** Tên trộm (CN-38): đứng ở ô nào, trong bao có bao nhiêu CR; `tile` -1 là đang vắng, `back` là vòng quay lại. */
export type ThiefSnapshot = { tile: number; bag: number; back: number }
/** Rồng đang đòi cống (CN-38): những nhà phải góp, ai đã chọn xong; `seats` rỗng là không đòi. Chọn bao nhiêu thì giữ kín tới lúc lật. */
export type TributeSnapshot = { seats: string[]; chosen: string[] }
/** Lần đòi cống gần nhất; `gave` xếp theo `seats`, `victim` rỗng là góp đủ. `seq` 0 là chưa có. */
export type LastTributeSnapshot = { seq: number; need: number; total: number; victim: string; seats: string[]; gave: number[] }
/** Của trời cho gần nhất (CN-38): `item` là số thứ tự món trong vali (`drift`), hay mã lá bà con dúi cho (`kin`); `tile` là ô được thêm nhà nhờ thùng gạch, -1 là không. */
export type LuckSnapshot = { seq: number; kind: '' | 'drift' | 'kin'; player: string; item: string; tile: number }

/** Lần ma hù gần nhất (CN-40): ma nào, ai bị hù ở ô nào, rơi bao nhiêu cho ai; `to` rỗng là chỉ giật mình. `seq` 0 là chưa có. */
export type ScareSnapshot = { seq: number; ghost: string; victim: string; to: string; amount: number; tile: number }

/**
 * Đảo bay (CN-41): `cracks` vết nứt trên trứng, `hatched` vòng trứng nở (0 là chưa), `side` cạnh rồng mẹ nhìn, `home` ô rồng con đậu (-1 là không),
 * `eclipse` vòng có Nguyệt Thực, `last` ô người đi trước vừa dừng, `locks` mã ô → khóa tới hết vòng nào.
 */
export type SkySnapshot = { cracks: number; hatched: number; side: number; home: number; eclipse: number; last: number; locks: Record<string, number> }

/** Phạt Nguội hay Mùa Cưới vừa trả (CN-07); `player` rỗng là chưa có. `fee − paid` là phần thiếu. */
export type FeeSnapshot = { player: string; fee: number; paid: number }

/**
 * Nợ đang chờ (CN-08); `debtor` rỗng là không nợ, `creditor` rỗng là ngân hàng. `loan` là mã khoản vay tới hạn,
 * `begged`: đã năn nỉ hay xin khất trong lần nợ này; `broke`: bán hết cũng không đủ, còn xoay hoặc chịu thua (CN-35).
 */
export type DebtSnapshot = { debtor: string; creditor: string; amount: number; reason: '' | 'rent' | 'fee' | 'card' | 'signal' | 'repay'; loan: string; begged: boolean; broke: boolean }

/** Khoản đang vay (CN-35), cả bàn cùng thấy: `lender` rỗng là ngân hàng, `amount` đã gồm lãi, `due` là vòng tới hạn, `tile` là ô làm tin hay -1. */
export type LoanSnapshot = { id: string; lender: string; borrower: string; amount: number; due: number; tile: number; extended: boolean }

/**
 * Lần bị loại gần nhất (CN-08); `player` rỗng là chưa có, `creditor` rỗng là ngân hàng.
 * `reason` rỗng là phá sản, `surrender` là bỏ cuộc, `removed` là được cho rời ván khi vắng (CN-12).
 */
export type BankruptSnapshot = { player: string; creditor: string; reason: '' | 'surrender' | 'removed' }

/**
 * Tạm dừng (CN-12); `reason` rỗng là đang chạy, `absent` là chờ người vắng, `saved` là cả nhóm lưu và tạm dừng.
 * `tradeLeft`: mili giây còn lại của giao dịch lúc dừng.
 */
export type PauseSnapshot = { reason: '' | 'absent' | 'saved'; tradeLeft: number }

/** Phiếu đang mở (CN-12); `id` rỗng là không có. `target` là ghế được đề nghị cho rời ván, hay cho bot đánh thay (CN-13). */
export type VoteSnapshot = { id: string; kind: '' | 'pause' | 'remove' | 'bot'; by: string; target: string; agreed: string[] }

/** Vì sao có dòng nhật ký (CN-15). `transfer`, `triple-double`, `lost-card`: quân bị đưa ra ô 10, 0 CR; `festival`: chọn chỗ mở hội chợ, 0 CR; `refuse`: không chịu đi theo cai ngục; `spared`: `from` vừa ra đôi nên khỏi trả thuê cho `to`, 0 CR; `card-move`, `card-up`, `card-down`: lá đưa quân đi, thêm hay mất nhà, 0 CR.
 * `loan`: cho vay, `repay`: trả nợ vay; `seize`: ô làm tin của `from` về `to`; `extend`: `to` cho `from` khất; `owe`, `mercy`: `to` cho `from` ghi nợ hay giảm nửa tiền thuê; bốn việc sau 0 CR (CN-35).
 * `spray`: rồng phun nước, `amount` là phần của mỗi người còn trong ván, `from` và `to` đều rỗng; `snatch`: rồng quắp tiền của `from` (CN-37).
 * CN-38: `tribute`: `from` góp cống; `thief`: trộm tới hay chạy tới ô `tile`, 0 CR; `rob`: trộm móc của `from`; `catch`: `to` bắt được trộm; `drift-in`: vali dạt vào ô `tile`, 0 CR; `drift`: `to` mở vali, trúng ổ kiến thì `from` mất tiền; `storm-warn`: bão sắp vào cạnh có ô `tile`, 0 CR; `storm`: `from` mất một cấp ở ô `tile`, 0 CR; `kin`: bà con dúi cho `to`.
 * CN-39, nước dâng, 0 CR: `flood`: mảnh có ô đầu là `tile` vừa ngập; `ebb`: nước rút hẳn.
 * CN-40: `scare`: `from` bị ma hù ở ô `tile`, rơi tiền cho `to`; 0 CR và `to` rỗng là chỉ giật mình.
 * CN-39, đều 0 CR trừ `treasure`: `anger`: rồng nổi giận; `sink`: đảo chìm rồi vỡ bốn; `quake`: `from` mất một cấp ở ô `tile` vì đảo chìm; `wave`: `from` bị sóng đẩy lùi về ô `tile`; `scale`: `to` được Vảy Rồng; `shield`: vảy đỡ tiền thuê cho `from`, `to` là chủ ô `tile`; `whirl`: `from` bị cuốn tới ô `tile`; `treasure`: `to` mở Kho Báu; `blow`: `from` thổi `to` lùi về ô `tile`; `swap`: `from` đổi chỗ với `to`; `pearl`: `to` được tung thêm; `ride`: `from` cưỡi rồng tới ô `tile`. * CN-41, 0 CR trừ `feed`, `bless`: `lift`: đảo bay lên trời; `crack`, `hatch`: trứng nứt, nở; `feed`: rồng con ăn của `from`; `perch`: rồng đậu ở ô `tile`; `bless`: `to` về nhà mình trên cạnh chúc phúc;
 * `free`: `from` khỏi trả thuê ô `tile`; `half`: `from` dùng thẻ Nửa Thuê; `climb`, `descend`: lên, xuống vòng sen; `steer`: tự chọn số bước; còn lại là tên ô mây, ô sen, `tile` là ô bị tác động; `pardoned`: Tòa Sen đỡ cống cho `from`.
 */
export type LogReason =
  // Map Tết (CN-42): đổi bàn, góp lồng đèn, giao thừa, dâng lễ, mừng lân, lì xì
  | 'tet'
  | 'lanterns'
  | 'new-year'
  | 'offering'
  | 'lion'
  | 'lucky'
  | 'salary'
  | 'buy'
  | 'rent'
  | 'fee'
  | 'card'
  | 'signal'
  | 'build'
  | 'takeover'
  | 'festival'
  | 'sell'
  | 'sell-land'
  | 'trade'
  | 'bankrupt'
  | 'surrender'
  | 'removed'
  | 'transfer'
  | 'triple-double'
  | 'lost-card'
  | 'refuse'
  | 'spared'
  | 'card-move'
  | 'card-up'
  | 'card-down'
  | 'loan'
  | 'repay'
  | 'seize'
  | 'extend'
  | 'owe'
  | 'mercy'
  | 'gift'
  | 'spray'
  | 'snatch'
  | 'tribute'
  | 'thief'
  | 'rob'
  | 'catch'
  | 'drift-in'
  | 'drift'
  | 'storm-warn'
  | 'storm'
  | 'kin'
  | 'anger'
  | 'sink'
  | 'quake'
  | 'wave'
  | 'scale'
  | 'shield'
  | 'whirl'
  | 'treasure'
  | 'blow'
  | 'swap'
  | 'pearl'
  | 'ride'
  | 'scare'
  | 'flood'
  | 'ebb'
  | 'lift'
  | 'crack'
  | 'hatch'
  | 'feed'
  | 'perch'
  | 'bless'
  | 'free'
  | 'half'
  | 'peach'
  | 'lock'
  | 'bell'
  | 'wind'
  | 'rainbow'
  | 'thunder'
  | 'mirror'
  | 'pardon'
  | 'pardoned'
  | 'star'
  | 'comet'
  | 'eclipse'
  | 'climb'
  | 'descend'
  | 'steer'

/**
 * Một khoản tiền từ `from` sang `to` (CN-15, BR-08); rỗng là ngân hàng. `tile` -1 là không gắn ô.
 * `seq` tăng dần trong ván.
 */
export type LogEntry = { seq: number; from: string; to: string; amount: number; reason: LogReason; tile: number }

/**
 * Đề nghị đang chờ (CN-09); `id` rỗng là không có. `deadline` là mốc ms của máy chủ.
 * `kind` rỗng là đổi đất; `loan`: vay, `extend`: xin khất, `rent`: năn nỉ tiền thuê (CN-35), khi đó `borrower` là người vay hay xin.
 */
export type TradeSnapshot = {
  kind: '' | 'loan' | 'extend' | 'rent'
  borrower: string
  /** Số tiền hỏi vay; với `extend`, `rent` là số đang nợ */
  amount: number
  rate: number
  term: number
  /** Ô làm tin, -1 là không */
  tile: number
  /** Mã khoản vay xin khất */
  loan: string
  id: string
  from: string
  to: string
  giveTiles: number[]
  giveCredits: number
  giveCards: string[]
  /** Giá từng ô, xếp theo `giveTiles`; rỗng là không tính tiền ô (CN-34) */
  givePrices: number[]
  getTiles: number[]
  getCredits: number
  getCards: string[]
  getPrices: number[]
  /** Đã trả giá qua lại mấy lần */
  counters: number
  deadline: number
}

/** Đề nghị giao dịch gần nhất đã đóng (CN-09); `result` rỗng là chưa có. */
export type LastTradeSnapshot = {
  id: string
  from: string
  to: string
  kind: TradeSnapshot['kind']
  result: '' | 'accepted' | 'declined' | 'cancelled' | 'expired' | 'invalid'
}

/** Ảnh chụp trạng thái công khai (dạng JSON của GameState trên server). */
export type PlayerSnapshot = {
  name: string
  /** Nhân vật đang giữ, không trùng ghế khác (CN-20): `kinh`, `muc`, `song`, `lua`. */
  character: string
  /** Đã tự chọn nhân vật, không chỉ là được gán sẵn lúc vào phòng (CN-20). */
  picked: boolean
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
  /** Đang giữ Vảy Rồng: lần trả thuê kế tiếp được miễn (CN-39). */
  scale: boolean
  /** Đồ trên đảo bay (CN-41): thẻ Nửa Thuê, Tòa Sen đỡ một lần cống, Cầu Vồng cho lượt sau */
  half: boolean
  pardon: boolean
  rainbow: boolean
  /** Đang ở vòng sen: lên từ bến nào (-1 là không), còn mấy ô thì hết vòng */
  ringFrom: number
  ringLeft: number
  /** Đã phá sản, ra khỏi thứ tự lượt (CN-08). */
  bankrupt: boolean
  /** Mất kết nối quá 90 giây khi đang chơi, ván chờ người này (CN-12). */
  absent: boolean
  /** Bot đang đánh thay người vắng này; vào lại là tắt (CN-13). */
  bot: boolean
  /** Vừa để hết giờ, máy chủ đánh giùm; bấm gì đó là hết (CN-28). */
  idle: boolean
  /** Số liệu cả ván cho màn kết thúc (CN-28): thuê đã thu, đã trả, số lần ra đảo, số cấp nhà đã xây, số lần mua lại đất. */
  rentIn: number
  rentOut: number
  jailed: number
  built: number
  taken: number
  /** Cách đối xử với nhau, cho danh hiệu (CN-36) */
  lent: number
  borrowed: number
  kind: number
  haggled: number
  /** CR đã góp cống, số lần bắt được trộm (CN-38) */
  given: number
  busted: number
  /** Làm ma (CN-40): đang ám ô nào, -1 là chưa ám; vòng dời chỗ gần nhất, 0 là chưa; số lần hù được người */
  haunt: number
  hauntRound: number
  scares: number
  /** Thứ hạng, vòng và lý do lúc ra khỏi ván; 0 và rỗng là còn trong ván. */
  place: number
  outRound: number
  outBy: '' | 'bankrupt' | 'surrender' | 'removed'
}
export type GameSnapshot = {
  protocolVersion: number
  stateVersion: number
  phase: GamePhase
  turn: string
  turnStep: TurnStep
  /** Hết giờ cho việc đang chờ, mốc ms của máy chủ; 0 là không tính giờ (CN-28). `turnMs` là cả khoảng được cho. */
  turnDeadline: number
  turnMs: number
  /** Vòng đang chơi, từ 1; 0 là chưa vào ván (CN-24). */
  round: number
  /** sessionId theo thứ tự lượt, có khi phase là 'playing'. */
  order: string[]
  lastRoll: number[]
  /** Mã ô → sessionId của chủ */
  owners: Record<string, string>
  lastRent: RentSnapshot
  /** Mã ô → cấp 1–5 (5 là khách sạn); thiếu khoá là cấp 0 */
  levels: Record<string, number>
  /** Ô đang có hội chợ, thuê gấp đôi; -1 là chưa có (CN-26) */
  festival: number
  /** Hình của đảo: còn nguyên, `broken` là vỡ bốn (ô khe mã 40–47, CN-39), `sky` là bay trên trời (ô mây 48–55, ô sen 56–67, CN-41) */
  isle: '' | 'broken' | 'sky' | 'tet'
  sky: SkySnapshot
  /** Mảnh đảo đang ngập, 0–3 theo chiều đi từ mảnh có ô 00; -1 là không (CN-39) */
  flood: number
  /** Chuyện bất ngờ trong ván (CN-38): `drift` là ô có vali, `storm` là cạnh bão sắp vào (0–3); -1 là không */
  thief: ThiefSnapshot
  drift: number
  storm: number
  tribute: TributeSnapshot
  lastTribute: LastTributeSnapshot
  lastLuck: LuckSnapshot
  lastScare: ScareSnapshot
  /** Vì sao bị cai ngục bắt, khi bước là `arrest`; rỗng là không (CN-06) */
  arrest: '' | ArrestReason
  lastSignal: SignalSnapshot
  lastCard: CardSnapshot
  lastGift: GiftSnapshot
  lastFee: FeeSnapshot
  debt: DebtSnapshot
  lastBankrupt: BankruptSnapshot
  trade: TradeSnapshot
  lastTrade: LastTradeSnapshot
  loans: LoanSnapshot[]
  pause: PauseSnapshot
  vote: VoteSnapshot
  /** Nhật ký, dòng mới nhất ở cuối, tối đa 100 dòng (CN-15) */
  log: LogEntry[]
  /** sessionId người thắng khi phase là 'ended'; rỗng là chưa có. */
  winner: string
  players: Record<string, PlayerSnapshot>
}
