import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  BOARD,
  BUILD_COST,
  CARD_NAMES,
  HOTEL_LEVEL,
  LATER_SEAT_BONUS,
  MAX_SIGNAL_TRIES,
  MIN_BID,
  SIGNAL_FEE,
  cardKind,
  checkBuild,
  checkMortgage,
  checkSell,
  checkUnmortgage,
  levelOf,
  lotsIn,
  priceOf,
  redeemCost,
  rentOf,
  type BuildReason,
  type DistrictId,
} from '@benden/rules'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { BoardFrame } from './BoardFrame'
import { useSame } from './useSame'
import type { Playing } from './board/Dice'
import { LabelLayer } from './board/Labels'
import { DICE_SPOT, DISTRICT_COLOR, DISTRICT_NAME } from './board/layout'
import { DICE_MS, SHAKE_END_MS, arrivalMs, compare, cues } from './board/motion'
import { Waiting } from './Waiting'
import type { Levels } from './board/placement'
import { Gate, JOIN_ERROR_TEXT, JoinByCode, Login, isRoomCode, logout, pageUrl } from './Home'
import { FlyingMoney, Icon, Mine, OfferCard, RentCard, Rivals, RoundPill, Speaker } from './Hud'
import { Lobby } from './Lobby'
import { LogPanel } from './LogPanel'
import { MeterPanel, type Measuring } from './MeterPanel'
import { reactions, REACTION_MS, type Reaction } from './moods'
import { useGame, type GameTarget } from './net/useGame'
import { BotBanner, LeaveControls, PauseBanner, VotePanel } from './Pause'
import { METER_ON, markInteractive } from './perf'
import { Portrait } from './Portrait'
import { useReduceMotion, useScreen, useSound } from './settings'
import { play, silence } from './sound'
import { auctionResultText, bankruptText, cardText, debtText, feeText, lastTradeText, myPosition, playerName, rentText, sideText, signalText, tileName } from './text'
import { TileInfoCard, TileSelect } from './TilePanel'
import { FERRY_COLOR, Trade } from './Trade'

/** Bàn đầy để đo hiệu năng (`?do=1`): mỗi khu hai lô bốn nhà, một khách sạn. */
const FULL_LEVELS: Levels = Object.fromEntries(BOARD.filter((t) => t.kind === 'lot').map((t, i) => [t.id, i % 3 === 2 ? HOTEL_LEVEL : 4]))

const NO_LEVELS: Levels = {}
const NO_TILES: readonly number[] = []

/** Dưới mức phóng này tên ô đè nhau, ô chỉ in số (CN-15/AC-15). */
const COMPACT_ZOOM = 70

/** Bảng đang mở trong thẻ đáy (điện thoại) hay cột phải (máy tính); `trade` phủ cả màn hình. */
type Panel = 'trade' | 'build' | 'log' | 'menu'
const NAV = [
  ['trade', 'Giao dịch'],
  ['build', 'Xây nhà'],
  ['log', 'Nhật ký'],
] as const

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

/** Việc đáng nói nhất trong các dòng nhật ký vừa có, xếp từ quan trọng nhất. */
const NEWS: LogReason[] = ['rent', 'triple-double', 'transfer', 'card', 'fee', 'buy', 'auction', 'build', 'salary']
/** Thu thuê xong thì bàn còn phóng vào ô đó chừng này. */
const RENT_SHOT_MS = 4500

/** Diễn lại việc máy chủ vừa chốt (CN-19, CN-14, CN-25): lần tung trên bàn, nét mặt, tiếng, và việc vừa xảy ra khi quân tới nơi. */
function usePlayback(snapshot: GameSnapshot | null, reduced: boolean, sound: boolean) {
  const playing = useRef<Playing | null>(null)
  const last = useRef<GameSnapshot | null>(null)
  const [reaction, setReaction] = useState<Reaction | null>(null)
  const [moving, setMoving] = useState(false)
  /** Ván ngay trước lần tung đang xóc: bảng dừng ở đây tới khi mở cốc, không lộ kết quả (BR-CN19-03) */
  const [held, setHeld] = useState<GameSnapshot | null>(null)
  const reveal = useRef(0)
  /** Từ lúc xóc tới khi quân bắt đầu đi: camera nhìn vào đĩa */
  const [watching, setWatching] = useState(false)
  const leaveDice = useRef(0)
  const [news, setNews] = useState<LogEntry | null>(null)
  /** Ô vừa thu thuê, cho camera */
  const [rentTile, setRentTile] = useState<number | null>(null)
  const faces = useRef<number[]>([])
  const events = useRef<number[]>([])
  const stopReaction = useCallback(() => {
    faces.current.forEach(clearTimeout)
    faces.current = []
    setReaction(null)
  }, [])
  const stopEvents = useCallback(() => {
    events.current.forEach(clearTimeout)
    events.current = []
    setMoving(false)
    setRentTile(null)
  }, [])
  useEffect(
    () => () => {
      faces.current.forEach(clearTimeout)
      events.current.forEach(clearTimeout)
      clearTimeout(reveal.current)
      clearTimeout(leaveDice.current)
    },
    [],
  )
  useLayoutEffect(() => {
    const prev = last.current
    last.current = snapshot
    if (!snapshot) return
    const change = compare(prev, snapshot)
    if (change === 'same') return
    // Tab đang ẩn thì không diễn: mở lại là thấy trạng thái mới nhất (CN-17/AC-09).
    if (change === 'missed' || !prev || document.hidden) {
      playing.current = null
      clearTimeout(reveal.current)
      clearTimeout(leaveDice.current)
      setHeld(null)
      setWatching(false)
      stopReaction()
      stopEvents()
      setNews(null)
      return
    }
    const roll = change.roll
    if (roll) playing.current = reduced ? null : { ...roll, start: performance.now() }
    if (roll && !reduced) {
      clearTimeout(reveal.current)
      clearTimeout(leaveDice.current)
      setHeld(prev)
      setWatching(true)
      leaveDice.current = window.setTimeout(() => setWatching(false), DICE_MS)
      reveal.current = window.setTimeout(() => setHeld(null), SHAKE_END_MS)
    }
    if (sound) play(cues(prev, snapshot, roll, reduced))

    const seen = prev.log[prev.log.length - 1]?.seq ?? 0
    const fresh = snapshot.log.filter((e) => e.seq > seen)
    const top = NEWS.flatMap((reason) => fresh.filter((e) => e.reason === reason))[0]
    if (roll || top) {
      stopEvents()
      if (roll) setNews(null)
      if (roll) setMoving(true)
      const at = arrivalMs(roll, reduced)
      events.current = [
        window.setTimeout(() => {
          setMoving(false)
          if (top) setNews(top)
          if (top?.reason === 'rent') setRentTile(top.tile)
        }, at),
        window.setTimeout(() => setRentTile(null), at + RENT_SHOT_MS),
      ]
    }

    const react = reactions(prev, snapshot, roll, reduced)
    if (!react) return
    stopReaction()
    faces.current = [window.setTimeout(() => setReaction(react), react.at), window.setTimeout(stopReaction, react.at + REACTION_MS)]
  }, [snapshot, reduced, sound, stopReaction, stopEvents])
  return { playing, reaction, moving, news, rentTile, held, watching }
}

/** Mình còn phải tung chọn thứ tự không: chưa có kết quả, và thuộc nhóm bằng tổng nếu đang có nhóm đó. */
function mustOrderRoll(snapshot: GameSnapshot, me: string | null) {
  const mine = me ? snapshot.players[me] : undefined
  if (!mine || mine.orderRoll > 0) return false
  const tieRunning = Object.values(snapshot.players).some((p) => p.mustReroll)
  return !tieRunning || mine.mustReroll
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

/** Chữ thay cho nút Xây khi chưa xây được; lý do lấy từ chính `checkBuild` của rules, máy chủ vẫn kiểm lại. */
function buildBlockText(reason: BuildReason, district: number[], levels: GameSnapshot['levels'], cost: number) {
  switch (reason) {
    case 'uneven': {
      const lowest = district.reduce((m, t) => (levelOf(levels, t) < levelOf(levels, m) ? t : m))
      return `Xây đều: xây ${tileName(lowest)} trước`
    }
    case 'not-enough-credits':
      return `Không đủ tiền, cần ${cost} CR`
    case 'no-houses':
      return 'Hết nhà trong kho'
    case 'mortgaged':
      return 'Chuộc ô đang thế chấp trước'
    case 'no-hotels':
      return 'Hết khách sạn trong kho'
    default:
      return 'Không xây được'
  }
}

/** Ô muốn xin của một người, mở sẵn trong màn Giao dịch. */
type Ask = { to: string; tiles: number[] }

const DISTRICTS = Object.keys(DISTRICT_NAME) as DistrictId[]

/** Bảng Xây nhà (CN-05, YC-66): mỗi khu mình có đất một thẻ. Thiếu ô thì chỉ cách có ô đó, đủ khu thì hiện nút xây. */
function BuildPanel({
  snapshot,
  me,
  online,
  canTrade,
  onBuild,
  onAsk,
}: {
  snapshot: GameSnapshot
  me: string
  online: boolean
  canTrade: boolean
  onBuild: (tile: number) => void
  onAsk: (ask: Ask) => void
}) {
  const { owners, levels } = snapshot
  const credits = snapshot.players[me]?.credits ?? 0
  const deciding = snapshot.turnStep === 'buy' || snapshot.turnStep === 'auction'
  const districts = DISTRICTS.map((id) => {
    const lots = lotsIn(id).map((t) => t.id)
    const missing = lots.filter((t) => owners[String(t)] !== me)
    // Bot không giao dịch thay người vắng (CN-13).
    const holders = [...new Set(missing.map((t) => owners[String(t)] ?? ''))].filter((p) => p && snapshot.order.includes(p) && !snapshot.players[p]?.bot)
    return { id, lots, missing, holders, free: missing.filter((t) => !owners[String(t)]) }
  })
    .filter((d) => d.missing.length < d.lots.length)
    // Khu đủ lên đầu, rồi tới khu thiếu ít nhất, khu đổi được ngay.
    .sort((a, b) => a.missing.length - b.missing.length || b.holders.length - a.holders.length)
  if (districts.length === 0) return <p data-testid="build-empty">Bạn chưa có ô màu nào. Mua đủ các ô cùng màu là xây được nhà.</p>

  return (
    <div className="districts" data-testid="build-list">
      {districts.map(({ id, lots, missing, holders, free }) => (
        <section key={id} className="district" data-testid={`district-${id}`}>
          <h3 style={{ background: `color-mix(in srgb, ${DISTRICT_COLOR[id]} 75%, #fff)` }}>
            {DISTRICT_NAME[id]}
            <span>
              {missing.length === 0 ? 'Đủ ' : ''}
              {lots.length - missing.length}/{lots.length} ô
            </span>
          </h3>
          {missing.length > 0 ? (
            <>
              <ul className="lots">
                {lots.map((tile) => {
                  const owner = owners[String(tile)]
                  return (
                    <li key={tile} className={owner === me ? 'own' : ''}>
                      <strong>{tileName(tile)}</strong>
                      <small>{owner === me ? 'Của bạn' : owner ? `${playerName(snapshot, owner)} giữ` : 'Chưa ai mua'}</small>
                    </li>
                  )
                })}
              </ul>
              <div className="next">
                <p>
                  {free.length === missing.length
                    ? free.length === 1
                      ? `Đi trúng ${tileName(free[0]!)} thì mua, giá ${priceOf(free[0]!)} CR.`
                      : `Còn thiếu ${free.length} ô, đi trúng thì mua.`
                    : `Có thêm ${missing.map(tileName).join(', ')} là xây được nhà.`}
                </p>
                {canTrade &&
                  holders.map((to) => (
                    <button key={to} disabled={!online} onClick={() => onAsk({ to, tiles: missing.filter((t) => owners[String(t)] === to) })} data-testid="ask-trade">
                      Đổi với {snapshot.players[to]!.name}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <ul className="sites">
              {lots.map((tile) => {
                const level = levelOf(levels, tile)
                const cost = BUILD_COST[id]
                const rent = (at: number) => rentOf(tile, owners, { ...levels, [tile]: at }, {}, snapshot.round)?.rent ?? 0
                const check = checkBuild(tile, me, credits, owners, levels, snapshot.bank, snapshot.mortgaged)
                const top = level >= HOTEL_LEVEL
                const block = snapshot.turn !== me ? 'Chờ lượt' : deciding ? 'Đang mua hoặc đấu giá' : check.ok ? '' : buildBlockText(check.reason, lots, levels, cost)
                return (
                  <li key={tile} data-testid="build-row">
                    <div>
                      <strong>{tileName(tile)}</strong>
                      <span className="homes" role="img" aria-label={top ? 'Khách sạn' : `${level} nhà`}>
                        {top ? <i className="hotel" /> : [1, 2, 3, 4].map((n) => <i key={n} className={n <= level ? 'on' : ''} />)}
                      </span>
                      <small>{top ? `Khách sạn, thuê ${rent(level)} CR` : block || `Thuê ${rent(level)} lên ${rent(level + 1)} CR`}</small>
                    </div>
                    {!top && !block && (
                      <button disabled={!online} onClick={() => onBuild(tile)} aria-label={`${level === HOTEL_LEVEL - 1 ? 'Lên khách sạn' : 'Xây nhà'} ở ${tileName(tile)}, ${cost} CR`} data-testid="build">
                        {level === HOTEL_LEVEL - 1 ? `Khách sạn ${cost} CR` : `Xây ${cost} CR`}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}

const ASSET_BLOCK: Record<string, string> = {
  'has-buildings': 'Khu còn nhà: bán hết nhà trước',
  uneven: 'Bán đều: bán ở ô nhiều nhà nhất trước',
}

/** Mục "Cần tiền gấp?" (CN-08): bán nhà, thế chấp, chuộc trong lượt mình. Đóng sẵn, tự mở khi đang trả nợ. */
function CashPanel({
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
    <details
      key={String(inDebt)}
      className="money"
      open={inDebt}
      // Bảng cuộn được: vừa mở thì kéo mục này lên đầu, không thì chỉ thấy mỗi tiêu đề.
      onToggle={(e) => e.currentTarget.open && !inDebt && e.currentTarget.scrollIntoView({ block: 'start' })}
      data-testid="asset-list"
    >
      <summary data-testid="need-cash">{inDebt ? 'Kiếm tiền trả nợ' : 'Cần tiền gấp?'}</summary>
      <p>Thế chấp là cầm tạm ô đất để lấy tiền ngay. Ô vẫn là của bạn, nhưng không thu được tiền thuê và cả khu không xây được cho tới khi bạn chuộc lại.</p>
      <ul>
        {mine.map((tile) => {
          const lot = BOARD[tile]!
          const level = levelOf(levels, tile)
          const isMortgaged = !!mortgaged[String(tile)]
          const sell = checkSell(tile, me, owners, levels, bank)
          const mort = checkMortgage(tile, me, owners, levels, mortgaged)
          const redeem = checkUnmortgage(tile, me, credits, owners, mortgaged)
          const back = redeemCost(tile)
          const [label, act, testId, note] =
            level > 0
              ? sell.ok
                ? [`Bán ${level >= HOTEL_LEVEL ? 'khách sạn' : 'nhà'}, nhận ${sell.refund} CR`, onSell, 'sell-building', level >= HOTEL_LEVEL ? 'Khách sạn' : `${level} nhà`]
                : ['', onSell, '', ASSET_BLOCK[sell.reason] ?? 'Không bán được']
              : isMortgaged
                ? redeem.ok && !inDebt
                  ? [`Chuộc ${back} CR`, onUnmortgage, 'unmortgage', 'Đang thế chấp']
                  : ['', onUnmortgage, '', inDebt ? 'Đang thế chấp, trả nợ xong mới chuộc được' : `Đang thế chấp, chuộc cần ${back} CR`]
                : mort.ok
                  ? [`Nhận ${mort.value} CR`, onMortgage, 'mortgage', `Chuộc lại ${back} CR`]
                  : ['', onMortgage, '', ASSET_BLOCK[mort.reason] ?? 'Không thế chấp được']
          return (
            <li key={tile} data-testid="asset-row">
              <i style={{ background: lot.kind === 'lot' ? DISTRICT_COLOR[lot.district] : FERRY_COLOR }} />
              <div>
                <strong>{tileName(tile)}</strong>
                <small>{note}</small>
              </div>
              {label && (
                <button disabled={!online} onClick={() => act(tile)} data-testid={testId}>
                  {label}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </details>
  )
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
    <div className="notice">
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

/** Bàn của một phòng: vào theo `target`, hiện lỗi vào phòng và link mời (CN-11). */
export default function Game({ target, name }: { target: GameTarget; name: string }) {
  const [selected, setSelected] = useState<number | null>(null)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [fitKey, setFitKey] = useState(0)
  const [compact, setCompact] = useState(false)
  const [measuring, setMeasuring] = useState<Measuring | null>(null)
  const [reduced, setReduced] = useReduceMotion()
  const [sound, setSound] = useSound()
  const [copied, setCopied] = useState(false)
  const portrait = useScreen()
  const labels = useRef<HTMLDivElement>(null)
  const hud = useRef<HTMLDivElement>(null)
  // Chạm ô trên bàn thì thông tin ô phải hiện ra: đóng bảng đang mở.
  const selectOnBoard = useCallback((tile: number) => {
    setSelected(tile)
    setPanel(null)
  }, [])
  const toggle = (next: Panel) => {
    setSelected(null)
    setAsk(null)
    setPanel((p) => (p === next ? null : next))
  }
  const onZoom = useCallback((zoom: number) => setCompact(zoom < COMPACT_ZOOM), [])
  const { status, snapshot: live, sessionId, lastResult, joinError, moved, pending, roomId, leave, pickCharacter, setReady, newGame, requestPause, requestRemove, requestBot, answerVote, resume, surrender, orderRoll, roll, endTurn, buy, decline, bid, passBid, build, payJail, playCard, mortgage, unmortgage, sellBuilding, proposeTrade, acceptTrade, declineTrade, cancelTrade } =
    useGame(target, name)
  const { playing: playing3d, reaction, moving, news, rentTile, held, watching } = usePlayback(live, reduced, sound)
  const snapshot = held ?? live
  const connected = status === 'online'
  const paused = !!snapshot?.pause.reason
  // Ván tạm dừng: mọi nút chơi tắt, chỉ còn dải tạm dừng và phiếu (BR-CN12-03).
  const online = connected && !paused && !held
  const playing = snapshot?.phase === 'playing'
  const ended = snapshot?.phase === 'ended'
  const inGame = playing || ended
  const lobby = snapshot?.phase === 'lobby'
  // Đề nghị giao dịch đang chờ: người đề nghị chỉ huỷ được (BR-CN09-05).
  const tradePending = !!snapshot?.trade.id
  const myTurn = !!snapshot && playing && snapshot.turn === sessionId
  const enoughPlayers = !!snapshot && Object.keys(snapshot.players).length >= 2
  const canOrderRoll = !!snapshot && enoughPlayers && mustOrderRoll(snapshot, sessionId)
  const offerTile = snapshot ? myPosition(snapshot) : 0
  const offerPrice = priceOf(offerTile) ?? 0
  const canAfford = !!snapshot && !!sessionId && (snapshot.players[sessionId]?.credits ?? 0) >= offerPrice
  const mine = snapshot && sessionId ? snapshot.players[sessionId] : undefined
  const canPaySignal = (mine?.credits ?? 0) >= SIGNAL_FEE
  const myPass = mine?.cards.find((c) => cardKind(c) === 'pass')
  // Đang chơi: cấp nhà theo máy chủ (khoá chuỗi → số); trước ván: bàn trống, đang đo thì bàn đầy.
  // Mỗi lần nhận trạng thái là một đối tượng mới: giữ đối tượng cũ khi nội dung không đổi, bàn 3D khỏi dựng lại (CN-17/AC-17).
  const levels: Levels = useSame(
    inGame && snapshot
      ? Object.fromEntries(Object.entries(snapshot.levels).map(([tile, level]) => [Number(tile), level]))
      : METER_ON
        ? FULL_LEVELS
        : NO_LEVELS,
  )

  // Chỉ tô ô bấm Xây được ngay lúc này (YC-30); máy chủ vẫn kiểm lại.
  const canBuild = useMemo(() => {
    const mine = snapshot && sessionId ? snapshot.players[sessionId] : undefined
    return snapshot && sessionId && myTurn && online && !tradePending && (snapshot.turnStep === 'roll' || snapshot.turnStep === 'end')
      ? BOARD.filter(
          (t) => checkBuild(t.id, sessionId, mine?.credits ?? 0, snapshot.owners, snapshot.levels, snapshot.bank, snapshot.mortgaged).ok,
        ).map((t) => t.id)
      : NO_TILES
  }, [snapshot, sessionId, myTurn, online, tradePending])
  const buildable = useSame(canBuild)
  // Bấm tung thì xúc xắc lắc ngay, mặt nào ngửa vẫn chờ máy chủ (CN-17/AC-14).
  const sent = pending === 'roll' || pending === 'orderRoll'
  const tossing = sent || !!held

  // Camera (BR-CN25-02): việc đang diễn ra ở một ô thì phóng vào đó; nút góc phải đổi tay, tới việc kế tiếp thì về tự động.
  const event =
    !portrait || !playing || moving || !snapshot
      ? null
      : snapshot.auction.id
        ? snapshot.auction.tile
        : snapshot.turnStep === 'buy'
          ? offerTile
          : rentTile
  const [shot, setShot] = useState<'near' | 'far' | null>(null)
  useEffect(() => {
    // Quân dừng mà không có việc gì thì giữ góc người chơi vừa chọn.
    if (moving || event !== null) setShot(null)
  }, [event, moving])
  // Đang xóc thì điện thoại phóng vào đĩa, mở cốc xong lùi ra xem quân đi.
  const focus = portrait && (sent || watching) && !reduced && !lobby ? DICE_SPOT : shot === 'far' ? null : shot === 'near' ? (mine?.position ?? 0) : event
  const switchView = () => {
    if (portrait) setShot(focus === null ? 'near' : 'far')
    setFitKey((n) => n + 1)
  }

  /** Đo xong hay dừng thì đưa góc nhìn về như cũ: lúc đo bàn tự xoay. */
  const measure = (next: Measuring | null) => {
    setMeasuring(next)
    if (!next) setFitKey((n) => n + 1)
  }

  const joined = !!snapshot
  useEffect(() => {
    if (joined) markInteractive()
  }, [joined])

  // Mình mắc nợ: nút bán nhà, thế chấp nằm ở bảng Xây nhà, nên mở bảng đó (BR-CN15-03).
  const inDebt = !!sessionId && snapshot?.debt.debtor === sessionId
  useEffect(() => {
    if (inDebt) setPanel('build')
  }, [inDebt])

  const canTrade = !!snapshot && myTurn && !tradePending && ['roll', 'end', 'debt'].includes(snapshot.turnStep)
  const trading = panel === 'trade' && canTrade

  // Phòng vừa tạo: địa chỉ thành `?room=<mã>` để tải lại hay chép link vẫn về đúng phòng.
  useEffect(() => {
    if (roomId && new URLSearchParams(location.search).get('room') !== roomId) {
      history.replaceState(null, '', pageUrl({ room: roomId }))
    }
  }, [roomId])

  if (joinError === 'auth-failed') return <Login />
  if (joinError) {
    return (
      <Gate testId="join-failed" cast="duo">
        <p className="error" data-testid="join-error">
          {JOIN_ERROR_TEXT[joinError]}
        </p>
        <JoinByCode onJoin={(code) => location.assign(pageUrl({ room: code }))} />
        <button className="primary" data-testid="create-room" onClick={() => location.assign(pageUrl({ create: true }))}>
          Tạo phòng mới
        </button>
      </Gate>
    )
  }
  const inviteLink = roomId ? `${location.origin}/?room=${roomId}` : ''
  const switches = (
    <>
      <button aria-pressed={sound} onClick={() => { if (sound) silence(); setSound(!sound) }} data-testid="sound">
        Âm thanh <b>{sound ? 'Bật' : 'Tắt'}</b>
      </button>
      <button aria-pressed={reduced} onClick={() => setReduced(!reduced)} data-testid="reduce-motion">
        Giảm chuyển động <b>{reduced ? 'Bật' : 'Tắt'}</b>
      </button>
    </>
  )

  const closePanel = (
    <button className="close" aria-label="Đóng bảng" onClick={() => setPanel(null)} data-testid="close-panel">
      <Icon name="close" size={20} />
    </button>
  )

  return (
    <div className={reduced ? 'app still' : 'app'}>
      <div className="board">
        <BoardFrame
          levels={levels}
          selected={selected ?? (playing && !moving && (snapshot.turnStep === 'buy' || snapshot.auction.id) ? (snapshot.auction.id ? snapshot.auction.tile : offerTile) : null)}
          buildable={buildable}
          live={inGame}
          reduced={reduced}
          onSelect={selectOnBoard}
          snapshot={live}
          playing={playing3d}
          tossing={sent && !reduced}
          labels={labels}
          fitKey={fitKey}
          focus={focus}
          compact={compact}
          onZoom={onZoom}
          measuring={measuring}
        />
        <LabelLayer layer={labels} />
        {METER_ON && <MeterPanel measuring={measuring} onMeasure={measure} levels={levels} />}
      </div>

      {/* Chữ trạng thái cho trình đọc màn hình; mất mạng thì có dòng cảnh báo riêng ở thẻ đáy. */}
      <div className="sr" aria-live="polite">
        <p data-testid="status">{STATUS_TEXT[status]}</p>
        {snapshot && <p data-testid="phase">{lobby ? 'Phòng chờ' : playing ? 'Đang chơi' : ended ? 'Ván đã kết thúc' : 'Đang chọn người đi trước'}</p>}
        {lobby && <p data-testid="invite-link">{inviteLink}</p>}
      </div>

      {!snapshot && (
        <div className="loading">
          {status === 'offline' ? (
            <>
              <p>{STATUS_TEXT[status]}</p>
              <button className="primary" data-testid="rejoin" onClick={() => location.reload()}>
                Vào lại ván
              </button>
            </>
          ) : (
            <Waiting label={STATUS_TEXT[status]} />
          )}
        </div>
      )}

      {snapshot && lobby && (
        <Lobby
          snapshot={snapshot}
          me={sessionId}
          online={online}
          reduced={reduced}
          portrait={portrait}
          inviteLink={inviteLink}
          code={roomId && isRoomCode(roomId) ? roomId : ''}
          small={METER_ON}
          onPick={pickCharacter}
          onReady={setReady}
          onLeave={() => void logout(leave)}
        />
      )}

      {snapshot && !lobby && (
        <div className={`hud${panel && !trading ? ' open' : ''}`} ref={hud}>
          <Rivals snapshot={snapshot} me={sessionId} reaction={reaction} reduced={reduced} />
          {playing && <RoundPill round={snapshot.round} />}
          <div className="board-tools">
            <button aria-label={focus === null && portrait ? 'Về ô đang đứng' : 'Xem toàn bàn'} onClick={switchView} data-testid="fit-board">
              <Icon name={focus === null && portrait ? 'zoomIn' : 'view'} size={23} />
            </button>
            <button aria-label="Tuỳ chọn" aria-pressed={panel === 'menu'} onClick={() => toggle('menu')} data-testid="tab-menu">
              <Icon name="menu" size={23} />
            </button>
          </div>

          <aside className="deck">
            {sessionId && mine && <Speaker snapshot={snapshot} me={sessionId} reaction={reaction} news={news} portrait={portrait} />}
            {sessionId && mine && <Mine snapshot={snapshot} me={sessionId} tossing={tossing} reaction={reaction} portrait={portrait} />}

            <div className="context">
              {/* Mọi thứ đang chờ người chơi bấm nằm trên cùng, thấy ở mọi bảng (BR-CN25-03). */}
              <div className="urgent" data-testid="actions">
                {!connected && <p className="warn">{STATUS_TEXT[status]}</p>}
                {status === 'offline' && roomId && (
                  <button className="primary" data-testid="rejoin" onClick={() => location.reload()}>
                    Vào lại ván
                  </button>
                )}
                {ended && (
                  <div className="winner">
                    <Portrait character={snapshot.players[snapshot.winner]?.character ?? ''} mood="win" size={76} />
                    <div>
                      <h2 data-testid="winner">{playerName(snapshot, snapshot.winner)} thắng ván</h2>
                      <p>Mấy người còn lại: cháy túi toàn tập.</p>
                    </div>
                  </div>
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
                {lastResult && !lastResult.ok && (
                  <p className="warn" data-testid="command-error">
                    {COMMAND_ERROR_TEXT[lastResult.reason ?? ''] ?? `Lệnh bị từ chối: ${lastResult.reason}`}
                  </p>
                )}
                {snapshot.phase === 'order' && <p data-testid="order-bonus">Đi sau thì được bù: mỗi bậc thêm {LATER_SEAT_BONUS} CR đầu ván.</p>}
                {playing && snapshot.turnStep === 'buy' && !myTurn && !moving && (
                  <p>
                    {playerName(snapshot, snapshot.turn)} đang quyết định mua {tileName(offerTile)}
                  </p>
                )}
              </div>

              {panel === null && selected !== null && <TileInfoCard snapshot={snapshot} me={sessionId} id={selected} onClose={() => setSelected(null)} />}
              {playing && myTurn && snapshot.turnStep === 'buy' && (
                <div className="buy">
                  <p className="sr">
                    Mua {tileName(offerTile)} · {offerPrice} CR
                  </p>
                  {panel === null && selected === null && <OfferCard key={offerTile} snapshot={snapshot} tile={offerTile} me={sessionId} portrait={portrait} />}
                </div>
              )}
              {/* Màn dọc: thẻ thu thuê đứng chỗ hàng nút Giao dịch, Xây nhà, Nhật ký, nên chỉ hiện cùng lúc bàn phóng vào ô đó. */}
              {panel === null && selected === null && news?.reason === 'rent' && (!portrait || rentTile !== null) && snapshot.players[news.to] && !snapshot.auction.id && (
                <RentCard snapshot={snapshot} entry={news} me={sessionId} portrait={portrait} />
              )}

              {inGame && panel === 'trade' && !trading && (
                <section className="panel">
                  {closePanel}
                  <h2>Giao dịch</h2>
                  <p>{tradePending ? 'Đang có một đề nghị chờ trả lời.' : 'Tới lượt bạn mới rủ đổi được. Giờ cứ ngồi tính kèo đi đã.'}</p>
                </section>
              )}
              {inGame && panel === 'build' && (
                <section className="panel" data-testid="panel-build">
                  {closePanel}
                  <h2>{inDebt ? 'Trả nợ' : 'Xây nhà'}</h2>
                  {/* Đang nợ thì bảng này mở ra để kiếm tiền, không phải để xây (BR-CN15-03). */}
                  {playing && !tradePending && !inDebt && sessionId && (
                    <BuildPanel
                      snapshot={snapshot}
                      me={sessionId}
                      online={online}
                      canTrade={canTrade}
                      onBuild={build}
                      onAsk={(next) => {
                        setAsk(next)
                        setPanel('trade')
                      }}
                    />
                  )}
                  {canTrade && sessionId && (
                    <CashPanel snapshot={snapshot} me={sessionId} online={online} onMortgage={mortgage} onUnmortgage={unmortgage} onSell={sellBuilding} />
                  )}
                  {!myTurn && <p className="hint">Tới lượt bạn thì xây, bán và thế chấp được ở đây.</p>}
                  {tradePending && <p className="hint">Đang có một đề nghị chờ trả lời.</p>}
                </section>
              )}
              {inGame && (
                <section className="panel" hidden={panel !== 'log'} data-testid="panel-log">
                  {closePanel}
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
              {panel === 'menu' && (
                <section className="panel menu" data-testid="panel-menu">
                  {closePanel}
                  <h2>Tuỳ chọn</h2>
                  {switches}
                  <TileSelect
                    tile={selected}
                    onSelect={(tile) => {
                      setSelected(tile)
                      setPanel(null)
                    }}
                  />
                  <button onClick={() => void navigator.clipboard?.writeText(inviteLink).then(() => setCopied(true), () => {})} data-testid="copy-invite">
                    Link của phòng này <b>{copied ? 'Đã chép' : 'Chép'}</b>
                  </button>
                  <p className="link" data-testid="invite-link">
                    {inviteLink}
                  </p>
                  <p data-testid="bank">
                    Kho còn {snapshot.bank.houses} nhà, {snapshot.bank.hotels} khách sạn
                  </p>
                  {playing && mine && !mine.bankrupt && (
                    <LeaveControls online={connected} canPause={snapshot.pause.reason !== 'saved' && !snapshot.vote.id} onPause={requestPause} onSurrender={surrender} />
                  )}
                  <button data-testid="logout" onClick={() => void logout(leave)}>
                    Đăng xuất
                  </button>
                </section>
              )}
            </div>

            <div className="controls">
              <div className={myTurn && mine?.signalLost && snapshot.turnStep === 'roll' ? 'moves lost' : 'moves'}>
                {ended && (
                  <button className="primary" disabled={!online} onClick={newGame} data-testid="new-game">
                    Chơi ván mới
                  </button>
                )}
                {snapshot.phase === 'order' && (
                  <button className="primary" disabled={!canOrderRoll || !online || tossing} onClick={orderRoll} data-testid="order-roll">
                    {!enoughPlayers ? 'Chờ thêm người' : tossing ? 'Đang xóc…' : canOrderRoll ? 'Tung chọn thứ tự' : 'Đã tung, chờ người khác'}
                  </button>
                )}
                {playing &&
                  (myTurn && snapshot.turnStep === 'end' ? (
                    <button className="primary" disabled={!online || tradePending} onClick={endTurn} aria-busy={pending === 'endTurn'} data-testid="end-turn">
                      Kết thúc lượt
                    </button>
                  ) : myTurn && snapshot.turnStep === 'buy' ? (
                    <>
                      <button className="soft" disabled={!online} onClick={decline} aria-busy={pending === 'decline'} data-testid="decline">
                        {portrait ? 'Đấu giá' : 'Đem đấu giá'}
                      </button>
                      <button className="primary" disabled={!online || !canAfford} onClick={buy} aria-busy={pending === 'buy'} data-testid="buy">
                        {canAfford ? `Mua ${offerPrice} CR` : 'Không đủ CR'}
                      </button>
                    </>
                  ) : (
                    <>
                      {myTurn && mine?.signalLost && snapshot.turnStep === 'roll' && (
                        <button className="soft" disabled={!online || !canPaySignal} onClick={payJail} aria-busy={pending === 'payJail'} data-testid="pay-signal">
                          {canPaySignal ? `Trả ${SIGNAL_FEE} CR` : 'Không đủ CR'}
                        </button>
                      )}
                      {myTurn && mine?.signalLost && snapshot.turnStep === 'roll' && myPass && (
                        <button className="soft" disabled={!online} onClick={() => playCard(myPass)} data-testid="use-card">
                          Dùng {CARD_NAMES.pass}
                        </button>
                      )}
                      <button
                        className="primary"
                        disabled={!myTurn || !online || snapshot.turnStep !== 'roll' || tradePending || tossing}
                        onClick={() => {
                          setPanel(null)
                          setSelected(null)
                          roll()
                        }}
                        data-testid="roll"
                      >
                        {!myTurn
                          ? 'Chờ lượt'
                          : tossing
                            ? 'Đang xóc…'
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
              </div>
              {inGame && (
                <nav>
                  {NAV.map(([id, label]) => (
                    <button key={id} aria-pressed={panel === id} onClick={() => toggle(id)} data-testid={`tab-${id}`}>
                      <Icon name={panel === id ? 'close' : id} size={23} />
                      {label}
                    </button>
                  ))}
                </nav>
              )}
            </div>
          </aside>
          {reaction && !reduced && <FlyingMoney reaction={reaction} area={hud} />}
        </div>
      )}

      {snapshot && trading && sessionId && <Trade snapshot={snapshot} me={sessionId} online={online} ask={ask} onPropose={proposeTrade} onClose={() => setPanel(null)} />}

      {/* Phủ lên trên, giữ nguyên bàn bên dưới. */}
      {moved && (
        <Gate testId="seat-moved" cast="duo">
          <h2>Ghế của bạn đang được dùng ở nơi khác</h2>
          <button className="primary" data-testid="take-back" onClick={() => location.reload()}>
            Chơi ở đây
          </button>
        </Gate>
      )}
    </div>
  )
}
