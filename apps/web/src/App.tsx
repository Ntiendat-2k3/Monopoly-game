import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import {
  BOARD,
  CARD_NAMES,
  cardKind,
  BUILD_COST,
  HOTEL_LEVEL,
  LATER_SEAT_BONUS,
  LATE_ROUND,
  MAX_SIGNAL_TRIES,
  MIN_BID,
  SIGNAL_FEE,
  TRANSFER_TILE,
  checkBuild,
  checkTrade,
  checkMortgage,
  checkSell,
  checkUnmortgage,
  mortgageValue,
  redeemCost,
  suggestTrades,
  levelOf,
  lotsIn,
  priceOf,
  type BuildReason,
} from '@benden/rules'
import type { GameSnapshot, TradeSideCommand } from '@benden/protocol'
import { BoardFrame, loadScene } from './BoardFrame'
import type { Playing } from './board/Dice'
import { compare, cues } from './board/motion'
import { DISTRICT_COLOR, DISTRICT_NAME } from './board/layout'
import type { Levels } from './board/placement'
import { LabelLayer } from './board/Labels'
import { MeterPanel, type Measuring } from './MeterPanel'
import { METER_ON, markInteractive } from './perf'
import { LogPanel } from './LogPanel'
import { TilePanel } from './TilePanel'
import { useReduceMotion, useSound } from './settings'
import { play, silence } from './sound'
import { useGame, type GameTarget } from './net/useGame'
import { displayName, useSession } from './net/auth'
import { reactions, restingMood, REACTION_MS, type Reaction } from './moods'
import { Portrait } from './Portrait'
import { Lobby } from './Lobby'
import { BotBanner, LeaveControls, PauseBanner, VotePanel } from './Pause'
import { Home, JOIN_ERROR_TEXT, Login, logout, pageUrl } from './Home'

/** Bàn mẫu để soi bố cục nhà (chỉ ở trình duyệt, chưa đi qua server). */
const DEMO_LEVELS: Levels = { 1: 1, 2: 2, 4: 3, 5: 4, 7: HOTEL_LEVEL, 21: 2, 23: HOTEL_LEVEL }
/** Bàn đầy để đo hiệu năng (`?do=1`): mỗi khu hai lô bốn nhà, một khách sạn. */
const FULL_LEVELS: Levels = Object.fromEntries(BOARD.filter((t) => t.kind === 'lot').map((t, i) => [t.id, i % 3 === 2 ? HOTEL_LEVEL : 4]))

/** Dưới mức phóng này tên ô đè nhau, nhãn chỉ còn số (AC-15). */
const COMPACT_ZOOM = 70

const TABS = [
  ['play', 'Ván chơi'],
  ['assets', 'Tài sản'],
  ['log', 'Nhật ký'],
] as const
type Tab = (typeof TABS)[number][0]

const STATUS_TEXT = {
  connecting: 'Đang kết nối…',
  online: 'Đã kết nối',
  reconnecting: 'Mất mạng, đang nối lại…',
  offline: 'Không kết nối được máy chủ',
} as const

/** Chữ của lệnh bị từ chối; lý do khác thì hiện mã. */
const COMMAND_ERROR_TEXT: Record<string, string> = {
  'save-failed': 'Máy chủ chưa lưu được, thử lại',
  'character-taken': 'Nhân vật này đã có người chọn',
  paused: 'Ván đang tạm dừng',
  'vote-pending': 'Đang có một phiếu chờ trả lời',
  'no-vote': 'Phiếu đã đóng',
  'not-absent': 'Người này đã vào lại',
  'already-bot': 'Bot đang đánh thay người này rồi',
  'seat-is-bot': 'Bot không giao dịch',
  'seat-absent': 'Chưa đủ người',
}

/** Mục tiêu khi mở trang: `?room=` thì vào phòng đó, `?create=1` thì tạo phòng, không có thì màn đầu. */
function initialTarget(): GameTarget | null {
  const q = new URLSearchParams(location.search)
  const room = q.get('room')
  if (room) return { kind: 'join', roomId: room }
  if (q.get('create')) return { kind: 'create' }
  return null
}

/** Đăng nhập → màn đầu (không có mã phòng) → bàn (CN-11). */
export default function App() {
  const session = useSession()
  const [target, setTarget] = useState<GameTarget | null>(initialTarget)
  const [name, setName] = useState<string | null>(null)
  const firstScreen = session.ready && (!session.user || !target)
  useEffect(() => {
    if (firstScreen) markInteractive()
    // Màn đầu bấm được rồi mới tải ngầm phần 3D; vào thẳng phòng thì `BoardFrame` tải.
    if (firstScreen) void loadScene().catch(() => {})
  }, [firstScreen])
  if (!session.ready) return <div className="screen">Đang tải…</div>
  if (!session.user) return <Login />
  const shown = name ?? displayName(session.user)
  if (!target)
    return (
      <Home
        user={session.user}
        name={shown}
        onCreate={(n) => {
          setName(n)
          setTarget({ kind: 'create' })
        }}
      />
    )
  return <Game target={target} name={shown} />
}

/** Diễn lại việc máy chủ vừa chốt (CN-19, CN-14): trả lần tung đang diễn trên bàn và phản ứng của chân dung, phát tiếng. */
function usePlayback(snapshot: GameSnapshot | null, reduced: boolean, sound: boolean) {
  const playing = useRef<Playing | null>(null)
  const last = useRef<GameSnapshot | null>(null)
  const [reaction, setReaction] = useState<Reaction | null>(null)
  const timers = useRef<number[]>([])
  const stopReaction = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setReaction(null)
  }, [])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useLayoutEffect(() => {
    const prev = last.current
    last.current = snapshot
    if (!snapshot) return
    const change = compare(prev, snapshot)
    if (change === 'same') return
    // Tab đang ẩn thì không diễn: mở lại là thấy trạng thái mới nhất (CN-17/AC-09).
    if (change === 'missed' || !prev || document.hidden) {
      playing.current = null
      stopReaction()
      return
    }
    if (change.roll) playing.current = reduced ? null : { ...change.roll, start: performance.now() }
    if (sound) play(cues(prev, snapshot, change.roll, reduced))
    const react = reactions(prev, snapshot, change.roll, reduced)
    if (!react) return
    stopReaction()
    timers.current = [window.setTimeout(() => setReaction(react), react.at), window.setTimeout(stopReaction, react.at + REACTION_MS)]
  }, [snapshot, reduced, sound, stopReaction])
  return { playing, reaction }
}

/** Chữ cạnh tên khi đang chọn người đi trước. */
function orderNote(p: GameSnapshot['players'][string]) {
  if (p.mustReroll && p.orderRoll === 0) return ' · tung lại'
  return p.orderRoll > 0 ? ` · tung ${p.orderRoll}` : ' · chưa tung'
}

/** Mình còn phải tung chọn thứ tự không: chưa có kết quả, và thuộc nhóm bằng tổng nếu đang có nhóm đó. */
function mustOrderRoll(snapshot: GameSnapshot, me: string | null) {
  const mine = me ? snapshot.players[me] : undefined
  if (!mine || mine.orderRoll > 0) return false
  const tieRunning = Object.values(snapshot.players).some((p) => p.mustReroll)
  return !tieRunning || mine.mustReroll
}

/** Ô người tới lượt đang đứng (ô đang được chào mua). */
function myPosition(snapshot: GameSnapshot) {
  return snapshot.players[snapshot.turn]?.position ?? 0
}

function tileName(id: number) {
  return BOARD[id]?.name ?? `ô ${id}`
}

/** Cấp công trình theo chữ: "2 nhà", "khách sạn"; cấp 0 là chuỗi rỗng. */
function levelText(level: number) {
  if (level <= 0) return ''
  return level >= HOTEL_LEVEL ? 'khách sạn' : `${level} nhà`
}

/** " (2 nhà)" sau tên lô trong danh sách sở hữu (CN-05). */
function levelNote(snapshot: GameSnapshot, tile: number) {
  const text = levelText(levelOf(snapshot.levels, tile))
  return text ? ` (${text})` : ''
}

/** Tên các lô, phà người này đang sở hữu, theo thứ tự ô. */
function ownedBy(snapshot: GameSnapshot, id: string) {
  return Object.entries(snapshot.owners)
    .filter(([, owner]) => owner === id)
    .map(([tile]) => Number(tile))
    .sort((x, y) => x - y)
    .map((tile) => tileName(tile) + levelNote(snapshot, tile) + (snapshot.mortgaged[String(tile)] ? ' (thế chấp)' : ''))
}

function playerName(snapshot: GameSnapshot, id: string) {
  return snapshot.players[id]?.name ?? '?'
}

/** Dòng kết quả đấu giá gần nhất; giá của mọi người chỉ công bố sau khi chốt (BR-07). */
function auctionResultText(snapshot: GameSnapshot) {
  const r = snapshot.lastAuction
  const tile = tileName(r.tile)
  if (!r.winner) return `Không ai trả giá, ${tile} vẫn vô chủ`
  const bids = Object.entries(r.bids)
    .map(([id, amount]) => `${playerName(snapshot, id)} ${amount > 0 ? amount : 'bỏ qua'}`)
    .join(', ')
  return `${playerName(snapshot, r.winner)} trúng ${tile} với ${r.price} CR · ${bids}`
}

/** Vòng đang chơi, báo trước lúc thuê gấp đôi; `soon` là còn không quá 5 vòng hay đã tới (CN-24). */
function RoundLine({ round }: { round: number }) {
  const left = LATE_ROUND - round
  const soon = left <= 5
  const text = left <= 0 ? 'tiền thuê đang gấp đôi' : soon ? `còn ${left} vòng nữa tiền thuê gấp đôi` : `từ vòng ${LATE_ROUND} tiền thuê gấp đôi`
  return (
    <p className={soon ? 'warn' : undefined} data-testid="round">
      Vòng {round} · {text}
    </p>
  )
}

/** Dòng thu thuê gần nhất (CN-04): "Kính trả Mực 4 CR thuê Hẻm Ăng-ten" kèm ghi chú gấp đôi, 2 phà, thiếu. */
function rentText(snapshot: GameSnapshot) {
  const r = snapshot.lastRent
  const notes = [
    r.doubled ? 'đủ khu, gấp đôi' : '',
    r.ferries === 2 ? 'chủ có 2 phà' : '',
    r.late ? `từ vòng ${LATE_ROUND}, gấp đôi` : '',
    levelText(r.level),
  ].filter(Boolean)
  // Chưa trả (đang nợ hay đã phá sản, CN-08) thì ghi là nợ.
  const base =
    r.paid < r.rent
      ? `${playerName(snapshot, r.payer)} nợ ${playerName(snapshot, r.owner)} ${r.rent} CR thuê ${tileName(r.tile)}`
      : `${playerName(snapshot, r.payer)} trả ${playerName(snapshot, r.owner)} ${r.paid} CR thuê ${tileName(r.tile)}`
  return [base, ...notes].join(' · ')
}

/** Dòng vào hay ra Mất tín hiệu gần nhất (CN-06), ghi lý do quân đổi vị trí (BR-08). */
function signalText(snapshot: GameSnapshot) {
  const s = snapshot.lastSignal
  const who = playerName(snapshot, s.player)
  switch (s.reason) {
    case 'transfer':
      return `${who} vào Mất tín hiệu: đứng ô ${tileName(TRANSFER_TILE)}`
    case 'triple-double':
      return `${who} vào Mất tín hiệu: đôi lần thứ ba`
    case 'paid':
      return `${who} trả ${s.paid} CR, ra khỏi Mất tín hiệu`
    case 'double':
      return `${who} tung đôi, ra khỏi Mất tín hiệu`
    case 'failed':
      return `${who} chưa ra được (đã thử ${s.tries}/${MAX_SIGNAL_TRIES})`
    case 'card':
      return `${who} dùng ${CARD_NAMES.pass}, ra khỏi Mất tín hiệu`
    case 'forced': {
      return s.paid < s.fee ? `${who} trượt lần thứ ba, nợ ${s.fee} CR và đi tiếp` : `${who} trượt lần thứ ba, trả ${s.paid} CR và đi tiếp`
    }
  }
}

/** Dòng lá sự kiện vừa rút (CN-07): "Kính rút Thư chuyển phát nhanh: nhận 80 CR". */
function cardText(snapshot: GameSnapshot) {
  const c = snapshot.lastCard
  const kind = cardKind(c.card)
  const head = `${playerName(snapshot, c.player)} rút ${CARD_NAMES[kind]}: `
  if (kind === 'courier') return `${head}nhận ${c.amount} CR`
  if (kind === 'pass') return `${head}giữ để ra khỏi Mất tín hiệu`
  return c.paid < c.amount ? `${head}nợ ${c.amount} CR` : `${head}trả ${c.paid} CR`
}

/** Dòng Phí hạ tầng vừa trả (CN-07): "Mực trả 100 CR Phí hạ tầng". */
function feeText(snapshot: GameSnapshot) {
  const f = snapshot.lastFee
  const who = playerName(snapshot, f.player)
  return f.paid < f.fee ? `${who} nợ ${f.fee} CR Phí hạ tầng` : `${who} trả ${f.paid} CR Phí hạ tầng`
}

/** Số giây còn lại tới `deadline` (giờ máy chủ), đếm lại mỗi nửa giây khi có đấu giá. */
function useSecondsLeft(deadline: number, running: boolean) {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setTick((n) => n + 1), 500)
    return () => clearInterval(timer)
  }, [running])
  // Tính theo giờ lúc vẽ: lần vẽ đầu đã đúng, bộ đếm chỉ để vẽ lại mỗi nửa giây.
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
}

function AuctionPanel({
  snapshot,
  me,
  online,
  onBid,
  onPass,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onBid: (amount: number) => void
  onPass: () => void
}) {
  const a = snapshot.auction
  const [amount, setAmount] = useState(MIN_BID)
  useEffect(() => setAmount(MIN_BID), [a.id])
  const seconds = useSecondsLeft(a.deadline, !!a.id)
  const myCredits = me ? (snapshot.players[me]?.credits ?? 0) : 0
  const inAuction = !!me && a.bidders.includes(me)
  const sent = !!me && a.submitted.includes(me)
  const canSend = online && inAuction && !sent

  return (
    <div className="auction" data-testid="auction">
      <p>
        Đấu giá {tileName(a.tile)} · vòng {a.round}
      </p>
      <p data-testid="auction-timer">còn {seconds} giây</p>
      <p>Ưu tiên khi hoà: {a.priority.map((id) => playerName(snapshot, id)).join(' → ')}</p>
      <ul>
        {a.bidders.map((id) => (
          <li key={id}>
            {playerName(snapshot, id)}: {a.submitted.includes(id) ? 'đã gửi' : 'chưa gửi'}
          </li>
        ))}
      </ul>
      {!inAuction ? (
        <p>Chỉ nhóm bằng giá đấu lại</p>
      ) : sent ? (
        <p>Đã gửi, chờ người khác</p>
      ) : (
        <>
          <input
            type="number"
            min={MIN_BID}
            max={myCredits}
            step={1}
            value={amount}
            onChange={(e) => setAmount(Math.floor(Number(e.target.value)))}
            data-testid="bid-amount"
          />
          <button className="primary" disabled={!canSend} onClick={() => onBid(amount)} data-testid="bid">
            Bỏ giá kín
          </button>
          <button disabled={!canSend} onClick={onPass} data-testid="pass-bid">
            Bỏ qua
          </button>
        </>
      )}
    </div>
  )
}

/** Chữ khi nút Xây tắt; lý do lấy từ chính `checkBuild` của rules, máy chủ vẫn kiểm lại. */
function buildBlockText(reason: BuildReason, district: number[], levels: GameSnapshot['levels']) {
  switch (reason) {
    case 'uneven': {
      const lowest = district.reduce((m, t) => (levelOf(levels, t) < levelOf(levels, m) ? t : m))
      return `Xây đều: xây ${tileName(lowest)} trước`
    }
    case 'not-enough-credits':
      return 'Không đủ CR'
    case 'no-houses':
      return 'Hết nhà trong kho'
    case 'mortgaged':
      return 'Khu có lô đang thế chấp'
    case 'no-hotels':
      return 'Hết khách sạn trong kho'
    default:
      return 'Không xây được'
  }
}

/** Mục "Xây" (CN-05): mỗi lô của các khu mình đủ một dòng, nút tắt kèm lý do. */
function BuildPanel({
  snapshot,
  me,
  online,
  onBuild,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onBuild: (tile: number) => void
}) {
  if (!me) return null
  const owners = snapshot.owners
  const districts = [...new Set(BOARD.flatMap((t) => (t.kind === 'lot' ? [t.district] : [])))]
    .map((d) => lotsIn(d).map((t) => t.id))
    .filter((ids) => ids.every((id) => owners[String(id)] === me))
  if (districts.length === 0) return null
  const credits = snapshot.players[me]?.credits ?? 0
  const myTurn = snapshot.turn === me
  const deciding = snapshot.turnStep === 'buy' || snapshot.turnStep === 'auction'

  return (
    <div className="build" data-testid="build-list">
      <h2>Xây</h2>
      <ul>
        {districts.flat().map((tile) => {
          const level = levelOf(snapshot.levels, tile)
          const lot = BOARD[tile]
          const cost = lot?.kind === 'lot' ? BUILD_COST[lot.district] : 0
          const district = districts.find((ids) => ids.includes(tile))!
          const check = checkBuild(tile, me, credits, owners, snapshot.levels, snapshot.bank, snapshot.mortgaged)
          const block = !myTurn
            ? 'Chờ lượt'
            : deciding
              ? 'Đang mua hoặc đấu giá'
              : check.ok
                ? ''
                : buildBlockText(check.reason, district, snapshot.levels)
          return (
            <li key={tile} data-testid="build-row">
              <span>
                {tileName(tile)} · {level >= HOTEL_LEVEL ? 'Khách sạn' : `${level} nhà`}
              </span>
              {level < HOTEL_LEVEL && (
                <>
                  <button disabled={!online || !!block} onClick={() => onBuild(tile)} data-testid="build">
                    Xây ({cost} CR)
                  </button>
                  {block && <span className="why">{block}</span>}
                </>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Dòng nợ đang chờ (CN-08): "Kính đang trả nợ Mực 44 CR"; người nợ thấy thêm số CR đang có. */
function debtText(snapshot: GameSnapshot, me: string | null) {
  const d = snapshot.debt
  const to = d.creditor ? playerName(snapshot, d.creditor) : 'ngân hàng'
  const base = `${playerName(snapshot, d.debtor)} đang trả nợ ${to} ${d.amount} CR`
  return d.debtor === me ? `${base} · đang có ${snapshot.players[d.debtor]?.credits ?? 0} CR` : base
}

/** Dòng phá sản gần nhất (CN-08). */
function bankruptText(snapshot: GameSnapshot) {
  const b = snapshot.lastBankrupt
  const what = b.reason === 'surrender' ? 'bỏ cuộc' : b.reason === 'removed' ? 'rời ván' : 'phá sản'
  return `${playerName(snapshot, b.player)} ${what}, tài sản về ${b.creditor ? playerName(snapshot, b.creditor) : 'ngân hàng'}`
}

const ASSET_BLOCK: Record<string, string> = {
  'has-buildings': 'Khu còn nhà: bán hết nhà trước',
  uneven: 'Bán đều: bán ở lô nhiều nhà nhất trước',
  'not-enough-credits': 'Không đủ CR',
}

/** Nửa phí xây của khu: số CR nhận khi bán một cấp (BR-CN08-02). */
function halfBuildCost(tile: number) {
  const lot = BOARD[tile]
  return lot?.kind === 'lot' ? BUILD_COST[lot.district] / 2 : 0
}

/** Mục "Tài sản" (CN-08): bán nhà, thế chấp, chuộc trong lượt mình, cả khi đang trả nợ. */
function AssetPanel({
  snapshot,
  me,
  online,
  onMortgage,
  onUnmortgage,
  onSell,
}: {
  snapshot: GameSnapshot
  me: string
  online: boolean
  onMortgage: (tile: number) => void
  onUnmortgage: (tile: number) => void
  onSell: (tile: number) => void
}) {
  const { owners, levels, mortgaged, bank } = snapshot
  const mine = Object.keys(owners).filter((t) => owners[t] === me).map(Number).sort((x, y) => x - y)
  if (mine.length === 0) return null
  const credits = snapshot.players[me]?.credits ?? 0
  const inDebt = snapshot.turnStep === 'debt'
  return (
    <div className="build" data-testid="asset-list">
      <h2>Tài sản</h2>
      <ul>
        {mine.map((tile) => {
          const level = levelOf(levels, tile)
          const isMortgaged = !!mortgaged[String(tile)]
          const sell = checkSell(tile, me, owners, levels, bank)
          const mort = checkMortgage(tile, me, owners, levels, mortgaged)
          const redeem = checkUnmortgage(tile, me, credits, owners, mortgaged)
          const why = level > 0
            ? sell.ok ? '' : ASSET_BLOCK[sell.reason] ?? 'Không bán được'
            : isMortgaged
              ? inDebt ? 'Đang trả nợ: chuộc sau' : redeem.ok ? '' : ASSET_BLOCK[redeem.reason] ?? 'Không chuộc được'
              : mort.ok ? '' : ASSET_BLOCK[mort.reason] ?? 'Không thế chấp được'
          return (
            <li key={tile} data-testid="asset-row">
              <span>
                {tileName(tile)}
                {level >= HOTEL_LEVEL ? ' · Khách sạn' : level > 0 ? ` · ${level} nhà` : ''}
                {isMortgaged ? ' · thế chấp' : ''}
              </span>
              {level > 0 ? (
                <button disabled={!online || !sell.ok} onClick={() => onSell(tile)} data-testid="sell-building">
                  {level >= HOTEL_LEVEL ? 'Bán khách sạn' : 'Bán nhà'} (+{sell.ok ? sell.refund : halfBuildCost(tile)} CR)
                </button>
              ) : isMortgaged ? (
                <button disabled={!online || inDebt || !redeem.ok} onClick={() => onUnmortgage(tile)} data-testid="unmortgage">
                  Chuộc ({redeemCost(tile)} CR)
                </button>
              ) : (
                <button disabled={!online || !mort.ok} onClick={() => onMortgage(tile)} data-testid="mortgage">
                  Thế chấp (+{mortgageValue(tile)} CR)
                </button>
              )}
              {why && <span className="why">{why}</span>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Liệt kê một bên đề nghị: "Phòng Thư, 50 CR, Thẻ thông hành"; rỗng là "không gì". */
function sideText(tiles: number[], credits: number, cards: string[]) {
  const parts = [...tiles.map(tileName), ...(credits > 0 ? [`${credits} CR`] : []), ...cards.map(() => CARD_NAMES.pass)]
  return parts.length ? parts.join(', ') : 'không gì'
}

/** Dòng đề nghị đang chờ (CN-09): ai đề nghị ai, đưa gì, lấy gì, còn bao lâu. */
function TradeOffer({
  snapshot,
  me,
  online,
  onAccept,
  onDecline,
  onCancel,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onAccept: (id: string) => void
  onDecline: (id: string) => void
  onCancel: (id: string) => void
}) {
  const t = snapshot.trade
  const seconds = useSecondsLeft(t.deadline, !!t.id)
  if (!t.id) return null
  return (
    <div className="buy">
      <p data-testid="trade-offer">
        {playerName(snapshot, t.from)} đề nghị {playerName(snapshot, t.to)}: đưa {sideText(t.giveTiles, t.giveCredits, t.giveCards)} · lấy{' '}
        {sideText(t.getTiles, t.getCredits, t.getCards)} · còn {seconds} giây
      </p>
      {me === t.to && (
        <>
          <button className="primary" disabled={!online} onClick={() => onAccept(t.id)} data-testid="accept-trade">
            Đồng ý
          </button>
          <button disabled={!online} onClick={() => onDecline(t.id)} data-testid="decline-trade">
            Từ chối
          </button>
        </>
      )}
      {me === t.from && (
        <button disabled={!online} onClick={() => onCancel(t.id)} data-testid="cancel-trade">
          Huỷ đề nghị
        </button>
      )}
    </div>
  )
}

/** Dòng đề nghị gần nhất đã đóng (CN-09). */
function lastTradeText(snapshot: GameSnapshot) {
  const l = snapshot.lastTrade
  const from = playerName(snapshot, l.from)
  const to = playerName(snapshot, l.to)
  switch (l.result) {
    case 'accepted':
      return `${to} đồng ý giao dịch với ${from}`
    case 'declined':
      return `${to} từ chối giao dịch với ${from}`
    case 'cancelled':
      return `${from} huỷ đề nghị`
    case 'expired':
      return `Đề nghị của ${from} hết giờ`
    default:
      return `Giao dịch của ${from} không còn hợp lệ`
  }
}

const TRADE_BLOCK: Record<string, string> = {
  'bad-trade': 'Chọn ít nhất một thứ để đổi',
  'not-owner': 'Ô không còn thuộc người đưa',
  'has-buildings': 'Khu còn nhà: bán hết nhà trước',
  'no-card': 'Không còn giữ thẻ đó',
  'not-enough-credits': 'Không đủ CR',
}

/** Mục "Giao dịch" (CN-09): chọn người, tích ô và thẻ hai bên, nhập CR, gửi đề nghị. */
function TradePanel({
  snapshot,
  me,
  online,
  onPropose,
}: {
  snapshot: GameSnapshot
  me: string
  online: boolean
  onPropose: (offer: { to: string; give: TradeSideCommand; get: TradeSideCommand }) => void
}) {
  // Bot không giao dịch thay người vắng (CN-13).
  const others = snapshot.order.filter((id) => id !== me && !snapshot.players[id]?.bot)
  const [to, setTo] = useState(others[0] ?? '')
  const [give, setGive] = useState<number[]>([])
  const [get, setGet] = useState<number[]>([])
  const [giveCards, setGiveCards] = useState<string[]>([])
  const [getCards, setGetCards] = useState<string[]>([])
  const [giveCredits, setGiveCredits] = useState(0)
  const [getCredits, setGetCredits] = useState(0)
  const target = others.includes(to) ? to : (others[0] ?? '')
  if (!target) return null
  // Đang nợ thì cần tiền, không gợi ý mua thêm lô (BR-CN23-03).
  const suggestions = snapshot.turnStep === 'debt' ? [] : suggestTrades(me, snapshot.owners, others)

  const owned = (id: string) =>
    Object.keys(snapshot.owners)
      .filter((t) => snapshot.owners[t] === id)
      .map(Number)
      .sort((x, y) => x - y)
  const built = (tile: number) => {
    const lot = BOARD[tile]
    return lot?.kind === 'lot' && lotsIn(lot.district).some((t) => levelOf(snapshot.levels, t.id) > 0)
  }
  const toggle = <T,>(list: T[], set: (v: T[]) => void, x: T) => set(list.includes(x) ? list.filter((y) => y !== x) : [...list, x])
  const fill = (o: (typeof suggestions)[number]['offer']) => {
    setTo(o.to)
    setGive(o.give.tiles)
    setGet(o.get.tiles)
    setGiveCards([])
    setGetCards([])
    setGiveCredits(o.give.credits)
    setGetCredits(o.get.credits)
  }
  const sideText = (s: { tiles: number[]; credits: number }) =>
    [
      ...s.tiles.map((t) => tileName(t) + (snapshot.mortgaged[String(t)] ? ' (thế chấp)' : '')),
      ...(s.credits ? [`${s.credits} CR`] : []),
    ].join(', ')
  const offer = {
    to: target,
    give: { tiles: give, credits: giveCredits, cards: giveCards },
    get: { tiles: get, credits: getCredits, cards: getCards },
  }
  const check = checkTrade(
    { from: me, ...offer },
    {
      owners: snapshot.owners,
      levels: snapshot.levels,
      credits: Object.fromEntries(Object.entries(snapshot.players).map(([id, p]) => [id, p.credits])),
      cards: Object.fromEntries(Object.entries(snapshot.players).map(([id, p]) => [id, p.cards])),
      active: snapshot.order,
    },
  )
  const column = (
    owner: string,
    tiles: number[],
    setTiles: (v: number[]) => void,
    cards: string[],
    setCards: (v: string[]) => void,
    credits: number,
    setCredits: (v: number) => void,
    side: 'give' | 'get',
  ) => (
    <div>
      <h3>{side === 'give' ? 'Đưa' : 'Lấy'}</h3>
      {owned(owner).map((tile) => (
        <label key={tile}>
          <input
            type="checkbox"
            checked={tiles.includes(tile)}
            disabled={built(tile)}
            onChange={() => toggle(tiles, setTiles, tile)}
            data-testid={`trade-${side}`}
            value={tile}
          />
          {tileName(tile)}
          {snapshot.mortgaged[String(tile)] ? ' (thế chấp)' : ''}
          {built(tile) ? ' · Khu còn nhà' : ''}
        </label>
      ))}
      {(snapshot.players[owner]?.cards ?? []).map((card) => (
        <label key={card}>
          <input type="checkbox" checked={cards.includes(card)} onChange={() => toggle(cards, setCards, card)} data-testid={`trade-${side}-card`} />
          {CARD_NAMES.pass}
        </label>
      ))}
      <label>
        CR{' '}
        <input
          type="number"
          min={0}
          step={10}
          value={credits}
          onChange={(e) => setCredits(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          data-testid={`trade-${side}-credits`}
        />
      </label>
    </div>
  )
  const send = () => {
    onPropose(offer)
    setGive([])
    setGet([])
    setGiveCards([])
    setGetCards([])
    setGiveCredits(0)
    setGetCredits(0)
  }

  return (
    <div className="build trade" data-testid="trade-panel">
      <h2>Giao dịch</h2>
      {suggestions.length > 0 && (
        <ul className="suggestions" data-testid="trade-suggestions">
          {suggestions.map(({ district, offer: o }) => (
            <li key={district} data-testid="trade-suggestion">
              <span>
                <span className="district" style={{ background: DISTRICT_COLOR[district] }} /> <b>Để đủ {DISTRICT_NAME[district]}:</b> lấy{' '}
                {sideText(o.get)} của {playerName(snapshot, o.to)}, đưa {sideText(o.give)}
              </span>
              <button onClick={() => fill(o)} data-testid="fill-trade">
                Điền sẵn
              </button>
            </li>
          ))}
        </ul>
      )}
      <label>
        Với{' '}
        <select
          value={target}
          onChange={(e) => {
            setTo(e.target.value)
            setGet([])
            setGetCards([])
            setGetCredits(0)
          }}
          data-testid="trade-to"
        >
          {others.map((id) => (
            <option key={id} value={id}>
              {playerName(snapshot, id)}
            </option>
          ))}
        </select>
      </label>
      <div className="trade-sides">
        {column(me, give, setGive, giveCards, setGiveCards, giveCredits, setGiveCredits, 'give')}
        {column(target, get, setGet, getCards, setGetCards, getCredits, setGetCredits, 'get')}
      </div>
      <button className="primary" disabled={!online || !check.ok} onClick={send} data-testid="propose-trade">
        Gửi đề nghị
      </button>
      {!check.ok && <span className="why">{TRADE_BLOCK[check.reason] ?? 'Không gửi được'}</span>}
    </div>
  )
}

/** Tiền thuê bay từ chân dung người trả sang người nhận (YC-29); danh sách đang ẩn thì thôi. */
function FlyingMoney({ reaction, list }: { reaction: Reaction; list: RefObject<HTMLUListElement | null> }) {
  const notes = useRef<(HTMLSpanElement | null)[]>([])
  useLayoutEffect(() => {
    const spot = (id: string) => {
      const el = list.current?.querySelector<HTMLElement>(`[data-seat="${CSS.escape(id)}"] .portrait`)
      return el?.offsetParent ? `translate(${el.offsetLeft}px, ${el.offsetTop + el.offsetHeight / 2 - 10}px)` : null
    }
    const flights = reaction.transfers.map((t, i) => {
      const from = spot(t.from)
      const to = spot(t.to)
      if (!from || !to) return null
      return notes.current[i]?.animate(
        [
          { transform: from, opacity: 0 },
          { transform: from, opacity: 1, offset: 0.15 },
          { transform: to, opacity: 1, offset: 0.8 },
          { transform: to, opacity: 0 },
        ],
        { duration: 1000, easing: 'ease-in-out' },
      )
    })
    return () => flights.forEach((f) => f?.cancel())
  }, [reaction, list])
  return reaction.transfers.map((t, i) => (
    <span
      key={i}
      className="flying"
      aria-hidden="true"
      data-testid="flying"
      ref={(el) => {
        notes.current[i] = el
      }}
    >
      {t.amount} CR
    </span>
  ))
}

function PlayersPanel({ snapshot, me, reaction, reduced }: { snapshot: GameSnapshot; me: string | null; reaction: Reaction | null; reduced: boolean }) {
  const list = useRef<HTMLUListElement>(null)
  // Khi đang chơi thì xếp theo thứ tự lượt.
  const seats = Object.keys(snapshot.players)
  // Phá sản thì xuống cuối danh sách (CN-08).
  const ids = snapshot.phase === 'order' ? seats : [...snapshot.order, ...seats.filter((id) => !snapshot.order.includes(id))]
  return (
    <ul className="players" data-testid="players" ref={list}>
      {ids.map((id) => {
        const p = snapshot.players[id]!
        return (
          <li key={id} className={id === snapshot.turn ? 'turn' : undefined} data-testid="player" data-seat={id}>
            <Portrait
              character={p.character}
              mood={reaction?.moods[id] ?? restingMood(snapshot, id)}
              size={40}
              hop={!reduced && reaction?.lead === id}
            />
            <span>
              {p.name}
              {id === me ? ' (bạn)' : ''}
              {snapshot.phase === 'order' ? orderNote(p) : ''}
              {p.signalLost ? ' · mất tín hiệu' : ''}
              {p.signalLost && p.signalTries > 0 ? ` · đã thử ${p.signalTries}/${MAX_SIGNAL_TRIES}` : ''}
              {p.cards.length === 1 ? ` · giữ ${CARD_NAMES.pass}` : p.cards.length > 1 ? ` · giữ ${p.cards.length} ${CARD_NAMES.pass}` : ''}
              {p.bankrupt ? ' · phá sản' : ''}
              {p.bot ? ' · bot đánh thay' : !p.connected ? (p.absent ? ' · vắng' : ' · mất kết nối') : ''}
            </span>
            <span className="credits" data-testid="position">
              ô {String(p.position).padStart(2, '0')} · {p.credits} CR
            </span>
            <span className="owned" data-testid="owned">
              {ownedBy(snapshot, id).join(', ')}
            </span>
          </li>
        )
      })}
      {reaction && !reduced && <FlyingMoney reaction={reaction} list={list} />}
    </ul>
  )
}

/** Bàn của một phòng: vào theo `target`, hiện lỗi vào phòng và link mời (CN-11). */
function Game({ target, name }: { target: GameTarget; name: string }) {
  const [demoLevels, setDemoLevels] = useState<Levels>(METER_ON ? FULL_LEVELS : DEMO_LEVELS)
  const [selected, setSelected] = useState<number | null>(null)
  const [tab, setTab] = useState<Tab>('play')
  const [fitKey, setFitKey] = useState(0)
  const [compact, setCompact] = useState(false)
  const [measuring, setMeasuring] = useState<Measuring | null>(null)
  const [reduced, setReduced] = useReduceMotion()
  const [sound, setSound] = useSound()
  const labels = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  // Chạm ô trên bàn thì thông tin ô phải hiện ra: rời thẻ Nhật ký và cuộn về đầu.
  const selectOnBoard = (tile: number) => {
    setSelected(tile)
    if (tab === 'log') setTab('play')
    body.current?.scrollTo({ top: 0 })
  }
  const onZoom = useCallback((zoom: number) => setCompact(zoom < COMPACT_ZOOM), [])
  const { status, snapshot, sessionId, lastResult, joinError, moved, roomId, leave, pickCharacter, setReady, newGame, requestPause, requestRemove, requestBot, answerVote, resume, surrender, orderRoll, roll, endTurn, buy, decline, bid, passBid, build, payJail, playCard, mortgage, unmortgage, sellBuilding, proposeTrade, acceptTrade, declineTrade, cancelTrade } =
    useGame(target, name)
  const { playing: playing3d, reaction } = usePlayback(snapshot, reduced, sound)
  const lots = BOARD.filter((t) => t.kind === 'lot')
  const connected = status === 'online'
  const paused = !!snapshot?.pause.reason
  // Ván tạm dừng: mọi nút chơi tắt, chỉ còn dải tạm dừng và phiếu (BR-CN12-03).
  const online = connected && !paused
  const playing = snapshot?.phase === 'playing'
  const ended = snapshot?.phase === 'ended'
  const inGame = playing || ended
  const lobby = snapshot?.phase === 'lobby'
  // Đề nghị giao dịch đang chờ: người đề nghị chỉ huỷ được (BR-CN09-05).
  const tradePending = !!snapshot?.trade.id
  const myTurn = !!snapshot && playing && snapshot.turn === sessionId
  const enoughPlayers = !!snapshot && Object.keys(snapshot.players).length >= 2
  const canOrderRoll = !!snapshot && enoughPlayers && mustOrderRoll(snapshot, sessionId)
  const offerPrice = snapshot ? (priceOf(myPosition(snapshot)) ?? 0) : 0
  const canAfford = !!snapshot && !!sessionId && (snapshot.players[sessionId]?.credits ?? 0) >= offerPrice
  const mine = snapshot && sessionId ? snapshot.players[sessionId] : undefined
  const canPaySignal = (mine?.credits ?? 0) >= SIGNAL_FEE
  const myPass = mine?.cards.find((c) => cardKind(c) === 'pass')
  // Đang chơi: cấp nhà theo máy chủ (khoá chuỗi → số); trước ván: bàn mẫu trên máy này.
  const levels: Levels = inGame
    ? Object.fromEntries(Object.entries(snapshot.levels).map(([tile, level]) => [Number(tile), level]))
    : demoLevels

  const ownerBadge = Object.fromEntries(
    Object.entries(snapshot?.owners ?? {}).map(([tile, owner]) => [Number(tile), snapshot?.players[owner]?.character ?? '']),
  )
  // Chỉ tô ô bấm Xây được ngay lúc này (YC-30); máy chủ vẫn kiểm lại.
  const buildable =
    snapshot && sessionId && myTurn && online && !tradePending && (snapshot.turnStep === 'roll' || snapshot.turnStep === 'end')
      ? BOARD.filter(
          (t) => checkBuild(t.id, sessionId, mine?.credits ?? 0, snapshot.owners, snapshot.levels, snapshot.bank, snapshot.mortgaged).ok,
        ).map((t) => t.id)
      : []

  /** Đo xong hay dừng thì đưa góc nhìn về như cũ: lúc đo bàn tự xoay. */
  const measure = (next: Measuring | null) => {
    setMeasuring(next)
    if (!next) setFitKey((n) => n + 1)
  }

  const joined = !!snapshot
  useEffect(() => {
    if (joined) markInteractive()
  }, [joined])

  // Mình mắc nợ: nút bán nhà, thế chấp nằm ở thẻ Tài sản, nên mở thẻ đó (BR-CN15-03).
  const inDebt = !!sessionId && snapshot?.debt.debtor === sessionId
  useEffect(() => {
    if (inDebt) setTab('assets')
  }, [inDebt])

  // Phòng vừa tạo: địa chỉ thành `?room=<mã>` để tải lại hay chép link vẫn về đúng phòng.
  useEffect(() => {
    if (roomId && new URLSearchParams(location.search).get('room') !== roomId) {
      history.replaceState(null, '', pageUrl({ room: roomId }))
    }
  }, [roomId])

  if (joinError === 'auth-failed') return <Login />
  if (joinError) {
    return (
      <div className="screen">
        <h1>Bến Đèn</h1>
        <p className="error" data-testid="join-error">
          {JOIN_ERROR_TEXT[joinError]}
        </p>
        <button className="primary" data-testid="create-room" onClick={() => location.assign(pageUrl({ create: true }))}>
          Tạo phòng mới
        </button>
      </div>
    )
  }
  const inviteLink = roomId ? `${location.origin}/?room=${roomId}` : ''
  const invite = inviteLink && (
    <div className="invite">
      <p>
        Link mời: <span data-testid="invite-link">{inviteLink}</span>
      </p>
      <button data-testid="copy-invite" onClick={() => void navigator.clipboard?.writeText(inviteLink)}>
        Chép link mời
      </button>
    </div>
  )

  return (
    <div className="app">
      {/* Phủ lên trên, giữ nguyên bàn bên dưới. */}
      {moved && (
        <div className="moved">
          <div className="screen" data-testid="seat-moved">
            <h1>Bến Đèn</h1>
            <p>Ghế của bạn đang được dùng ở nơi khác</p>
            <button className="primary" data-testid="take-back" onClick={() => location.reload()}>
              Chơi ở đây
            </button>
          </div>
        </div>
      )}
      <div className="board">
        <BoardFrame
          levels={levels}
          selected={selected}
          buildable={buildable}
          live={inGame}
          reduced={reduced}
          onSelect={selectOnBoard}
          snapshot={snapshot}
          playing={playing3d}
          labels={labels}
          fitKey={fitKey}
          onZoom={onZoom}
          measuring={measuring}
        />
        <LabelLayer layer={labels} ownerBadge={ownerBadge} compact={compact} />
        <div className="board-tools">
          <button onClick={() => setFitKey((n) => n + 1)} data-testid="fit-board">
            Toàn bàn
          </button>
          <button aria-pressed={reduced} onClick={() => setReduced(!reduced)} data-testid="reduce-motion">
            Giảm chuyển động
          </button>
          <button
            aria-pressed={sound}
            onClick={() => {
              if (sound) silence()
              setSound(!sound)
            }}
            data-testid="sound"
          >
            Âm thanh
          </button>
        </div>
        {METER_ON && <MeterPanel measuring={measuring} onMeasure={measure} levels={levels} />}
      </div>
      <aside className="panel" data-tab={inGame ? tab : 'play'}>
        {inGame && (
          <nav className="tabs">
            {TABS.map(([id, label]) => (
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)} data-testid={`tab-${id}`}>
                {label}
              </button>
            ))}
          </nav>
        )}
        <div className="body" ref={body}>
          {snapshot && <TilePanel snapshot={snapshot} me={sessionId} tile={selected} onSelect={setSelected} />}
          <section className="tab-play">
            <h1>Bến Đèn</h1>
            <p data-testid="status">{STATUS_TEXT[status]}</p>
            {!inGame && invite}
            {snapshot && (
              <>
                <p data-testid="phase">{lobby ? 'Phòng chờ' : playing ? 'Đang chơi' : ended ? 'Ván đã kết thúc' : 'Đang chọn người đi trước'}</p>
                {playing && <RoundLine round={snapshot.round} />}
                {lobby ? (
                  <Lobby snapshot={snapshot} me={sessionId} online={online} onPick={pickCharacter} onReady={setReady} />
                ) : (
                  <PlayersPanel snapshot={snapshot} me={sessionId} reaction={reaction} reduced={reduced} />
                )}
                {playing && mine && !mine.bankrupt && (
                  <LeaveControls
                    online={connected}
                    canPause={snapshot.pause.reason !== 'saved' && !snapshot.vote.id}
                    onPause={requestPause}
                    onSurrender={surrender}
                  />
                )}
                {!lobby && (
                  <p data-testid="bank">
                    Kho: {snapshot.bank.houses} nhà · {snapshot.bank.hotels} khách sạn
                  </p>
                )}
              </>
            )}
            {!inGame && (
              <>
                <h2>Xem thử nhà (chỉ trên máy này)</h2>
                <ul>
                  {lots.map((t) => (
                    <li key={t.id}>
                      <button
                        onClick={() => setDemoLevels((l) => ({ ...l, [t.id]: ((l[t.id] ?? 0) + 1) % (HOTEL_LEVEL + 1) }))}
                      >
                        {String(t.id).padStart(2, '0')} {t.name}: {levels[t.id] === HOTEL_LEVEL ? 'HOTEL' : `${levels[t.id] ?? 0} nhà`}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {/* Đang chơi thì danh sách người chơi lên trước: màn điện thoại thấp. */}
            {inGame && invite}
            <button className="logout" data-testid="logout" onClick={() => void logout(leave)}>
              Đăng xuất
            </button>
          </section>
          {snapshot && inGame && (
            <section className="tab-assets">
              {myTurn && sessionId && !tradePending && ['roll', 'end', 'debt'].includes(snapshot.turnStep) && (
                <AssetPanel
                  snapshot={snapshot}
                  me={sessionId}
                  online={online}
                  onMortgage={mortgage}
                  onUnmortgage={unmortgage}
                  onSell={sellBuilding}
                />
              )}
              {myTurn && sessionId && !snapshot.trade.id && ['roll', 'end', 'debt'].includes(snapshot.turnStep) && (
                <TradePanel snapshot={snapshot} me={sessionId} online={online} onPropose={proposeTrade} />
              )}
              {playing && !tradePending && <BuildPanel snapshot={snapshot} me={sessionId} online={online} onBuild={build} />}
              {!(playing && myTurn) && <p>Tới lượt bạn thì thế chấp, giao dịch và xây được ở đây.</p>}
            </section>
          )}
          {snapshot && inGame && (
            <section className="tab-log">
              {snapshot.lastAuction.tile >= 0 && <p data-testid="auction-result">{auctionResultText(snapshot)}</p>}
              {snapshot.lastRent.tile >= 0 && <p data-testid="last-rent">{rentText(snapshot)}</p>}
              {snapshot.lastSignal.player && <p data-testid="last-signal">{signalText(snapshot)}</p>}
              {snapshot.lastCard.player && <p data-testid="last-card">{cardText(snapshot)}</p>}
              {snapshot.lastFee.player && <p data-testid="last-fee">{feeText(snapshot)}</p>}
              {snapshot.lastBankrupt.player && <p data-testid="last-bankrupt">{bankruptText(snapshot)}</p>}
              {snapshot.lastTrade.result && <p data-testid="last-trade">{lastTradeText(snapshot)}</p>}
              <LogPanel snapshot={snapshot} me={sessionId} />
            </section>
          )}
        </div>
        {/* Mọi thứ đang chờ người chơi bấm nằm ở đây, luôn thấy ở mọi thẻ (BR-CN15-03). */}
        <div className="actions" data-testid="actions">
          {!connected && <p className="warn">{STATUS_TEXT[status]}</p>}
          {status === 'offline' && roomId && (
            <button className="primary" data-testid="rejoin" onClick={() => location.reload()}>
              Vào lại ván
            </button>
          )}
          {snapshot && (
            <>
              {ended && <p className="winner" data-testid="winner">{playerName(snapshot, snapshot.winner)} thắng ván</p>}
              {ended && (
                <button className="primary" disabled={!online} onClick={newGame} data-testid="new-game">
                  Chơi ván mới
                </button>
              )}
              {playing && paused && (
                <PauseBanner snapshot={snapshot} me={sessionId} online={connected} onResume={resume} onRemove={requestRemove} onBot={requestBot} />
              )}
              {playing && <BotBanner snapshot={snapshot} me={sessionId} online={connected} onRemove={requestRemove} />}
              {playing && <VotePanel snapshot={snapshot} me={sessionId} online={connected} onAnswer={answerVote} />}
              {playing && snapshot.debt.debtor && <p className="debt" data-testid="debt">{debtText(snapshot, sessionId)}</p>}
              {playing && !paused && snapshot.auction.id && (
                <AuctionPanel snapshot={snapshot} me={sessionId} online={online} onBid={bid} onPass={passBid} />
              )}
              {playing && !paused && (
                <TradeOffer
                  snapshot={snapshot}
                  me={sessionId}
                  online={online}
                  onAccept={acceptTrade}
                  onDecline={declineTrade}
                  onCancel={cancelTrade}
                />
              )}
              {!lobby && (
                <p data-testid="last-roll">
                  {snapshot.lastRoll.length ? `Lần tung gần nhất: ${snapshot.lastRoll.join(' + ')}` : 'Chưa ai tung'}
                </p>
              )}
              {lastResult && !lastResult.ok && (
                <p className="warn" data-testid="command-error">
                  {COMMAND_ERROR_TEXT[lastResult.reason ?? ''] ?? `Lệnh bị từ chối: ${lastResult.reason}`}
                </p>
              )}
              {snapshot.phase === 'order' && (
                <>
                  <p data-testid="order-bonus">Đi sau thì được bù: mỗi bậc thêm {LATER_SEAT_BONUS} CR đầu ván.</p>
                  <button className="primary" disabled={!canOrderRoll || !online} onClick={orderRoll} data-testid="order-roll">
                    {!enoughPlayers ? 'Chờ thêm người' : canOrderRoll ? 'Tung chọn thứ tự' : 'Đã tung, chờ người khác'}
                  </button>
                </>
              )}
              {playing && snapshot.turnStep === 'buy' && !myTurn && (
                <p>
                  {playerName(snapshot, snapshot.turn)} đang quyết định mua {tileName(myPosition(snapshot))}
                </p>
              )}
              {playing &&
                (myTurn && snapshot.turnStep === 'end' ? (
                  <button className="primary" disabled={!online || tradePending} onClick={endTurn} data-testid="end-turn">
                    Kết thúc lượt
                  </button>
                ) : myTurn && snapshot.turnStep === 'buy' ? (
                  <div className="buy">
                    <p>
                      Mua {tileName(myPosition(snapshot))} · {offerPrice} CR
                    </p>
                    <button className="primary" disabled={!online || !canAfford} onClick={buy} data-testid="buy">
                      {canAfford ? 'Mua' : 'Không đủ CR'}
                    </button>
                    <button disabled={!online} onClick={decline} data-testid="decline">
                      Không mua
                    </button>
                  </div>
                ) : (
                  <>
                    {myTurn && mine?.signalLost && snapshot.turnStep === 'roll' && (
                      <button disabled={!online || !canPaySignal} onClick={payJail} data-testid="pay-signal">
                        {canPaySignal ? `Trả ${SIGNAL_FEE} CR` : 'Không đủ CR'}
                      </button>
                    )}
                    {myTurn && mine?.signalLost && snapshot.turnStep === 'roll' && myPass && (
                      <button disabled={!online} onClick={() => playCard(myPass)} data-testid="use-card">
                        Dùng {CARD_NAMES.pass}
                      </button>
                    )}
                    <button
                      className="primary"
                      disabled={!myTurn || !online || snapshot.turnStep !== 'roll' || tradePending}
                      onClick={roll}
                      data-testid="roll"
                    >
                      {!myTurn
                        ? 'Chờ lượt'
                        : snapshot.turnStep === 'debt'
                          ? 'Đang trả nợ'
                          : snapshot.turnStep === 'auction'
                          ? 'Đang đấu giá'
                          : mine?.signalLost
                            ? `Tung tìm đôi (lần ${mine.signalTries + 1}/${MAX_SIGNAL_TRIES})`
                            : 'Tung xúc xắc'}
                    </button>
                  </>
                ))}
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
