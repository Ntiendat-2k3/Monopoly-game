import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BOARD, HOTEL_LEVEL, LATER_SEAT_BONUS, MAX_SIGNAL_TRIES, RIFTS, SIGNAL_FEE, STATIONS, TRADE_COUNTERS, canRide, festivalChoices, lockChoices, priceOf, rentOf } from '@benden/rules'
import type { GameSnapshot, LogReason, RentMercy } from '@benden/protocol'
import { BoardFrame } from './BoardFrame'
import { useSame } from './useSame'
import type { Playing } from './board/Dice'
import { LabelLayer } from './board/Labels'
import { CLIMB, CLOSE_IN, EMERGE, POSED, REIGN, SLAP, SPLASH, lake, leaveAt } from './board/lake'
import { AIM, LIFT, RISE, STRIKE, SUNK, UP } from './board/sinking'
import { DICE_SPOT, LAKE_SPOT, LIFT_SPOT, LIGHTHOUSE_SPOT, NEST_SPOT, SINK_SPOT } from './board/layout'
import { BITE_AT, BURST_AT } from './board/skyShow'
import { COMING_MS, SHOW_MS, awaitsRise, omenOf, omens, type Omen, type SkyOmen, type TetOmen } from './board/omens'
import { DICE_MS, OPEN_MS, QUICK_MS, SHAKE_END_MS, arrivalMs, compare, cues, type Cue, type Roll } from './board/motion'
import { Waiting } from './Waiting'
import type { Levels } from './board/placement'
import { Gate, JOIN_ERROR_TEXT, JoinByCode, Login, goHome, isRoomCode, pageUrl } from './Home'
import { DecisionCard, decisionOf } from './Decide'
import { RulesButton } from './Rules'
import { Tip, type TipId } from './Tip'
import { EndScreen, endRows } from './EndScreen'
import { Clock, FlyingMoney, Icon, Mine, Rivals, RoundPill, SayPanel, Speaker, ToldCard, canTell } from './Hud'
import { DebtPanel, FestivalPanel, LandPanel, RidePanel, raisedBy, salesOf, type Sold } from './Land'
import { DueNote, LoanForm, LoanPanel, RequestNotice } from './Loans'
import { HauntPanel, hauntSpots } from './Haunt'
import { Lobby } from './Lobby'
import { ClimbPanel, ISLE_GO, IslePanel, STEERS, SteerPanel, TilePick, chooserOf, steerTo, type IslePick } from './Sky'
import { GiftPanel, PointPanel } from './Social'
import { TributePanel, TributeReveal } from './Tribute'
import { ACT_REASONS, CARD_ONLY_MS, actExtras, actsOf, extrasOf, isGhost, pushedOff, type Extras } from './board/acts'
import { LogPanel, mergeLog, type LogLine } from './LogPanel'
import { MeterPanel, type Measuring } from './MeterPanel'
import { Arrest, PickCard } from './Overlays'
import { reactions, REACTION_MS, type Reaction } from './moods'
import { useGame, type GameTarget } from './net/useGame'
import { BotBanner, LeaveControls, PauseBanner, VotePanel } from './Pause'
import { METER_ON, markInteractive } from './perf'
import { AUTO_END_MS, useCall, useSecondsLeft, useTurnClock } from './turnClock'
import { useAutoEnd, useGraphics, useLook, useReduceMotion, useScreen, useSound, useVoice } from './settings'
import { hushDragon, play, silence } from './sound'
import { purseAfter, purseBefore, stagedOf, type Purse } from './stage'
import { surf, surfWait } from './board/surf'
import { hush, useTaunts } from './talk'
import { BagPanel, bagCount } from './Bag'
import { PASS_NAME, bankruptText, cardText, cr, debtText, feeText, lastTradeText, myPosition, netText, offerOf, playerName, rentText, sideText, signalText, tileName } from './text'
import { TileInfoCard, TileSelect } from './TilePanel'
import { Trade } from './Trade'

/** Bàn đầy để đo hiệu năng (`?do=1`): mỗi khu hai lô bốn nhà, một khách sạn. */
const FULL_LEVELS: Levels = Object.fromEntries(BOARD.filter((t) => t.kind === 'lot').map((t, i) => [t.id, i % 3 === 2 ? HOTEL_LEVEL : 4]))

const NO_LEVELS: Levels = {}
const NO_TILES: readonly number[] = []

/** Dưới mức phóng này tên ô đè nhau, ô chỉ in số (CN-15/AC-15). */
const COMPACT_ZOOM = 45

/** Bảng đang mở trong thẻ đáy (điện thoại) hay cột phải (máy tính); `trade` phủ cả màn hình. */
type Panel = 'haunt' | 'bag' | 'trade' | 'loan' | 'gift' | 'land' | 'log' | 'menu' | 'say'
const NAV = [
  ['trade', 'Giao dịch'],
  ['loan', 'Vay nợ'],
  ['land', 'Đất của tôi'],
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
  'seat-is-bot': 'Bot không giao dịch, không cho vay',
  'bank-limit': 'Ngân hàng không cho vay chừng đó',
  'tile-pledged': 'Ô này đang làm tin cho một khoản nợ',
  'already-extended': 'Khoản này đã khất một lần rồi',
  'already-begged': 'Hỏi một lần rồi, họ không chịu',
  'bank-loan': 'Ngân hàng không cho khất',
  'stale-state': 'Có người vừa chen ngang, bấm lại nhé',
  'bad-gift': 'Người này không còn trong ván',
  'seat-absent': 'Chưa đủ người',
  'must-offer': 'Rồng đang đòi cống, góp xong mới chơi tiếp',
  'no-tribute': 'Rồng nhận cống xong rồi',
  'already-offered': 'Bạn góp rồi',
  'not-ghost': 'Chưa cháy túi thì chưa làm ma được',
  'already-haunted': 'Vòng này ám rồi, chờ vòng sau',
  'bad-target': 'Không chọn được chỗ này, thử chỗ khác',
  'must-wait-isle': 'Đang chờ chọn kiểu đảo',
  'no-isle': 'Kiểu đảo đã chọn xong rồi',
  'not-host': 'Chủ phòng mới được chọn',
  'must-steer': 'Chọn đi mấy ô đã',
  'must-pick-tile': 'Chọn một ô đã',
}

/** Việc đáng nói nhất trong các dòng nhật ký vừa có, xếp từ quan trọng nhất. */
const NEWS: LogReason[] = ['bankrupt', 'surrender', 'removed', 'trade', 'takeover', 'seize', 'loan', 'mercy', 'owe', 'extend', 'rent', 'repay', 'gift', 'spared', 'free', 'card', 'shield', 'treasure', 'blow', 'swap', 'scale', 'pearl', 'ride', 'whirl', 'lock', 'peach', 'mirror', 'triple-double', 'transfer', 'lost-card', 'refuse', 'fee', 'buy', 'build', 'festival', 'bless', 'star', 'rainbow', 'pardon', 'climb', 'descend', 'pardoned', 'offering', 'salary']
/** Việc gắn với một ô: bàn còn phóng vào ô đó trong lúc thẻ báo hiện. */
const AT_TILE: ReadonlySet<LogReason> = new Set(['takeover', 'rent', 'spared', 'buy', 'build', 'treasure', 'blow', 'seize', 'drift-in', 'drift', 'catch', 'lock', 'peach', 'mirror', 'bless', 'free', 'climb', 'descend', 'comet', 'thunder', 'perch', 'lion'])
/** Thẻ báo hiện chừng này rồi nhường chỗ cho lời nhân vật. */
const TELL_MS = 4500
/** Còn việc khác chờ báo thì thẻ này nhường sớm hơn. */
const TELL_NEXT_MS = 2400

/** Việc của người khác tới giữa lúc quân đang đi: chờ quân tới nơi rồi mới báo (CN-19/AC-22). */
type Later = { top: LogLine | undefined; omen: Exclude<Omen, { kind: 'calm' | 'spray' | 'snatch' | 'sink' } | SkyOmen | TetOmen> | null; sounds: Cue[] }

/** Tiền đổi vì một lá: chính lá đó, và phí hay lương ở nơi lá đưa tới. */
const CARD_MONEY: ReadonlySet<LogReason> = new Set(['card', 'fee', 'salary', 'offering'])

/** Việc vừa xảy ra giữa hai trạng thái liền nhau. */
function newsOf(prev: GameSnapshot, next: GameSnapshot, me: string | null): LogLine | undefined {
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  // Chuyện bất ngờ có cảnh riêng, diễn trước (CN-38).
  const fresh = mergeLog(next.log.filter((e) => e.seq > seen && !ACT_REASONS.has(e.reason)))
  // Người bị loại, và giao dịch không kèm tiền, có thể không có dòng nhật ký: lấy từ trạng thái.
  const out = next.order.concat(prev.order).find((id) => next.players[id]?.bankrupt && !prev.players[id]?.bankrupt)
  if (out) return { seq: next.stateVersion, from: out, to: next.lastBankrupt.creditor, amount: 0, reason: next.lastBankrupt.reason || 'bankrupt', tile: -1 }
  // Vay, khất, năn nỉ mà được gật thì dòng nhật ký của nó đã nói đủ (CN-35).
  if (next.lastTrade.id && next.lastTrade.id !== prev.lastTrade.id && !(next.lastTrade.kind && next.lastTrade.result === 'accepted')) {
    const t = prev.trade
    const note = `Đưa ${sideText(t.giveTiles, t.giveCredits, t.giveCards, t.givePrices)}, lấy ${sideText(t.getTiles, t.getCredits, t.getCards, t.getPrices)}`
    return { seq: next.stateVersion, from: next.lastTrade.from, to: next.lastTrade.to, amount: 0, reason: 'trade', tile: -1, note }
  }
  const c = next.lastCard
  // Lá không dính tới tiền thì không có dòng nhật ký riêng.
  if (c.player && (c.seq !== prev.lastCard.seq || c.target !== prev.lastCard.target) && !fresh.some((e) => e.reason === 'card')) fresh.push({ seq: next.stateVersion, from: c.player, to: '', amount: 0, reason: 'card', tile: -1 })
  const top = NEWS.flatMap((reason) => fresh.filter((e) => e.reason === reason))[0]
  if (top?.reason !== 'card') return top
  // Một lá có thể đổi tiền nhiều dòng: cộng phần của mình; lá không đụng tới mình thì phần của người rút.
  const net = (id: string) => fresh.reduce((sum, e) => (CARD_MONEY.has(e.reason) ? sum + (e.to === id ? e.amount : 0) - (e.from === id ? e.amount : 0) : sum), 0)
  const who = me && net(me) !== 0 ? me : c.player
  const sum = net(who)
  return { ...top, from: sum > 0 ? '' : who, to: sum > 0 ? who : '', amount: Math.abs(sum) }
}

/** Rồng chui lên giữa hồ: nước nổ tung, gầm lúc vươn cổ. */
const RISE_CUES: Cue[] = [
  { sound: 'erupt', at: 0 },
  { sound: 'roar', at: (EMERGE + CLIMB * 0.6) * 1000 },
]
/** Bắt đầu lao xuống từ giây `leave`: đầu bổ xuống nước, rồi đuôi quật. */
const plungeCues = (leave: number): Cue[] => [
  { sound: 'splash', at: (leave + SPLASH) * 1000 },
  { sound: 'slap', at: (leave + SLAP) * 1000 },
]
/** Tiếng lúc rồng thu tiền: đang đứng chờ sẵn thì gầm luôn, còn `wait` giây nữa mới lên tới nơi thì có cả tiếng chui lên. */
const collectCues = (wait: number): Cue[] => [...(wait >= POSED ? RISE_CUES : wait > 0 ? [] : [{ sound: 'roar', at: 0 } as const]), ...plungeCues(wait + REIGN.snatch)]
/** Rồng dìm đảo (CN-39): lặn, phá nước vút lên, gầm trên trời, đâm xuống, đảo chìm rồi nổi lên. */
const SINK_CUES: Cue[] = [
  { sound: 'dive', at: 0 },
  { sound: 'thunder', at: 1200 },
  { sound: 'erupt', at: (LIFT + 0.25) * 1000 },
  { sound: 'roar', at: (AIM - 0.6) * 1000 },
  { sound: 'erupt', at: STRIKE * 1000 },
  { sound: 'thunder', at: (STRIKE + 0.12) * 1000 },
  { sound: 'wave', at: (SUNK - 0.6) * 1000 },
  { sound: 'wave', at: RISE * 1000 },
  { sound: 'splash', at: UP * 1000 },
]
/** Rồng mẹ bay một vòng thưởng hay đòi cống: gầm lúc rời ổ, tiền rơi. */
const FLY_CUES: Cue[] = [
  { sound: 'roar', at: 200 },
  { sound: 'pearl', at: 1900 },
]
/** Tiếng của cảnh hưởng ứng; cuối ván thì rồng leo tới đỉnh hải đăng mới gầm. */
const cueOf = (omen: Omen): Cue[] =>
  omen.kind === 'calm' || omen.kind === 'storm' ? [] : omen.kind === 'sink' ? SINK_CUES : omen.kind === 'snatch' ? collectCues(lake.rising) : omen.kind === 'spray' && omen.stay ? RISE_CUES : omen.kind === 'demand' && lake.rising === 0 ? [{ sound: 'roar', at: 0 }] : OMEN_CUE[omen.kind]
const OMEN_CUE: Record<Exclude<Omen['kind'], 'calm' | 'storm' | 'snatch' | 'sink'>, Cue[]> = {
  // Mở mắt, dựng cổ lên rồi mới gầm.
  roar: [{ sound: 'roar', at: 900 }],
  dive: [{ sound: 'dive', at: 0 }],
  pearl: [{ sound: 'pearl', at: 0 }],
  coil: [{ sound: 'roar', at: 3000 }],
  spray: [...RISE_CUES, ...plungeCues(leaveAt('spray'))],
  demand: RISE_CUES,
  // Đảo bay lên (CN-41): phá nước, gầm kéo đảo, đảo rời biển, qua cổng trời, bốn góc vỡ.
  lift: [
    { sound: 'dive', at: 0 },
    { sound: 'erupt', at: 1700 },
    { sound: 'roar', at: 3100 },
    { sound: 'thunder', at: 6200 },
    { sound: 'wave', at: 7000 },
    { sound: 'roar', at: 11_600 },
    { sound: 'pearl', at: 14_200 },
    { sound: 'thunder', at: 17_500 },
    { sound: 'roar', at: 24_800 },
  ],
  hatch: [
    { sound: 'thunder', at: 300 },
    { sound: 'roar', at: 2300 },
    { sound: 'erupt', at: BURST_AT * 1000 },
    { sound: 'pearl', at: BURST_AT * 1000 + 200 },
  ],
  fly: FLY_CUES,
  rear: [{ sound: 'roar', at: 0 }],
  feed: [{ sound: 'pearl', at: BITE_AT * 1000 }],
  perch: [{ sound: 'roar', at: 1500 }],
  // Map Tết (CN-42): trống đình mở màn, trống lân lúc các ô bay sang chữ U.
  feast: [
    { sound: 'drum', at: 0 },
    { sound: 'drum', at: 700 },
    { sound: 'drum', at: 1300 },
    { sound: 'drums', at: 2300, ms: 5700 },
  ],
  day: [{ sound: 'drum', at: 0 }],
  lanterns: [
    { sound: 'drum', at: 2500 },
    { sound: 'drums', at: 2900, ms: 2300 },
  ],
  // Ba tiếng trống đếm ngược, rồi pháo hoa.
  'new-year': [...[1500, 2500, 3500].map((at): Cue => ({ sound: 'drum', at })), ...[0, 300, 550, 800, 1000, 1400, 1900].map((at): Cue => ({ sound: 'firework', at: 4500 + at }))],
  lion: [{ sound: 'drums', at: 0, ms: 4600 }],
  lucky: [],
}

/** Nhà mất cấp giữa cảnh: tới lúc đó mới thấy mất. */
const BREAKS: ReadonlySet<LogReason> = new Set(['storm', 'sink', 'thunder'])

/** Cứ chừng này lại xem rồng đã tới chưa. */
const COMING_STEP_MS = 200
/** Rời tab lâu hơn chừng này thì thôi, chuyện cũ rồi. */
const GIFT_KEEPS_MS = 20_000

/** Diễn lại việc máy chủ vừa chốt (CN-19, CN-14, CN-25): lần tung trên bàn, nét mặt, tiếng, và việc vừa xảy ra khi quân tới nơi. */
function usePlayback(snapshot: GameSnapshot | null, me: string | null, reduced: boolean, sound: boolean) {
  const playing = useRef<Playing | null>(null)
  const last = useRef<GameSnapshot | null>(null)
  const [reaction, setReaction] = useState<Reaction | null>(null)
  const [moving, setMoving] = useState(false)
  /** Ván ngay trước lần tung, trước khi lật lá, trước khi lên xe: màn hình dừng ở đây tới khi quân đứng lại (BR-CN19-03) */
  const [held, setHeld] = useState<GameSnapshot | null>(null)
  /** Cốc đã mở hẳn: thấy số vừa tung, còn việc ở ô tới thì chưa */
  const [open, setOpen] = useState(true)
  const reveal = useRef(0)
  /** Lá vừa lật đang cho đọc */
  const [flipping, setFlipping] = useState(false)
  /** Tiền đang hiện lúc diễn các chuyện bất ngờ: cảnh nào tới lúc thì tiền của cảnh đó mới đổi (CN-19/AC-21) */
  const [purse, setPurse] = useState<Purse | null>(null)
  /** Quân chưa tới nơi, và những việc phải chờ nó */
  const flight = useRef(false)
  const waiting = useRef<Later[]>([])
  /** Từ lúc xóc tới khi quân bắt đầu đi: camera nhìn vào đĩa */
  const [watching, setWatching] = useState(false)
  /** Xe cảnh sát đang chở quân ra tù: camera lùi ra xem cả đường */
  const [riding, setRiding] = useState(false)
  /** Cảnh nền đang hưởng ứng chuyện gì (CN-32) */
  const [show, setShow] = useState<Omen['kind'] | null>(null)
  const showing = useRef(0)
  /** Diễn xong cả rồi, bảng kết quả mở được */
  const [closed, setClosed] = useState(false)
  /** Rồng tặng tiền lúc tab này đang ẩn: mở lại ngay thì diễn cho xem (CN-37/AC-18) */
  const gift = useRef({ at: -Infinity, line: null as LogLine | null })
  const endShow = useCallback(() => {
    clearTimeout(showing.current)
    setShow(null)
  }, [])
  const skipShow = useCallback(() => {
    endShow()
    setClosed(true)
  }, [endShow])
  const leaveDice = useRef(0)
  /** Chuyện bất ngờ đang diễn lần lượt (CN-38): bảng góp cống chờ diễn xong mới hiện */
  const [staging, setStaging] = useState(false)
  const queued = useRef(false)
  const [extras, setExtras] = useState<Extras | null>(null)
  /** Nhà trước trận bão, tới khi sét đánh xuống */
  const [standing, setStanding] = useState<GameSnapshot['levels'] | null>(null)
  const [news, setNews] = useState<LogLine | null>(null)
  /** Thẻ báo việc vừa xảy ra đang hiện */
  const [telling, setTelling] = useState(false)
  /** Ô quân đi tới bằng số bước vừa tung; null là không đi, hay bị đưa đi chỗ khác */
  const [landing, setLanding] = useState<number | null>(null)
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
    clearTimeout(reveal.current)
    clearTimeout(leaveDice.current)
    // Bị cắt giữa đường: quân về đích ngay.
    if (flight.current) playing.current = null
    flight.current = false
    waiting.current = []
    setHeld(null)
    setOpen(true)
    setWatching(false)
    setMoving(false)
    setFlipping(false)
    setRiding(false)
    setTelling(false)
    setStaging(false)
    setStanding(null)
    setPurse(null)
    queued.current = false
  }, [])
  useEffect(
    () => () => {
      faces.current.forEach(clearTimeout)
      events.current.forEach(clearTimeout)
      clearTimeout(reveal.current)
      clearTimeout(leaveDice.current)
      clearTimeout(showing.current)
    },
    [],
  )
  useLayoutEffect(() => {
    const prev = last.current
    last.current = snapshot
    if (!snapshot) return
    if (prev?.phase === 'ended' && snapshot.phase !== 'ended') omens.send({ kind: 'calm' })
    const change = compare(prev, snapshot)
    if (change === 'same') return
    // Tab đang ẩn thì không diễn: mở lại là thấy trạng thái mới nhất (CN-17/AC-09).
    if (change === 'missed' || !prev || document.hidden) {
      playing.current = null
      stopReaction()
      stopEvents()
      hushDragon()
      const sprayed = change !== 'missed' && prev && !reduced && omenOf(prev, snapshot)?.kind === 'spray' && snapshot.turnStep === 'roll' ? (snapshot.log.findLast((e) => e.reason === 'spray') ?? null) : null
      if (sprayed) gift.current = { at: performance.now(), line: sprayed }
      else if (change === 'missed' || change.roll) gift.current.at = -Infinity
      // Hai người góp cùng lúc cũng là lỡ một trạng thái: còn đang góp thì rồng vẫn đứng đòi.
      if (snapshot.turnStep !== 'tribute') {
        endShow()
        if (snapshot.phase !== 'ended') omens.send({ kind: 'calm' })
      }
      setNews(null)
      setExtras(snapshot.phase === 'playing' ? extrasOf(snapshot) : null)
      setClosed(snapshot.phase === 'ended')
      return
    }
    // Người khác tung thì xóc nhanh hơn, cả bàn khỏi chờ (CN-28/AC-09).
    const roll: Roll | null = change.roll?.dice && prev.phase === 'playing' && prev.turn !== me ? { ...change.roll, skip: QUICK_MS } : change.roll
    const skip = roll?.skip ?? 0
    const sounds = cues(prev, snapshot, roll, reduced)

    const top = newsOf(prev, snapshot, me)
    const big = omenOf(prev, snapshot)
    // Có người cháy túi hay hết ván thì chuyện đó lấn hết.
    const acts = big?.kind === 'coil' || big?.kind === 'dive' ? [] : actsOf(prev, snapshot, me)
    const scene = big?.kind === 'spray' || big?.kind === 'snatch' || big?.kind === 'sink' ? null : big
    if (!roll && flight.current && acts.length === 0 && big?.kind !== 'coil' && big?.kind !== 'dive' && snapshot.phase === prev.phase) {
      if (top || scene) waiting.current.push({ top, omen: scene, sounds })
      return
    }
    if (sound) play(sounds)
    if (roll) {
      endShow()
      hushDragon()
      gift.current.at = -Infinity
    }
    if (snapshot.phase !== 'ended') setClosed(false)
    if (!roll && !top && !scene && acts.length === 0) {
      if (!queued.current) setExtras(snapshot.phase === 'playing' ? extrasOf(snapshot) : null)
    } else {
      stopEvents()
      // Cảnh cũ bị cắt ngang: bàn về đúng trạng thái ngay trước.
      setExtras(prev.phase === 'playing' ? { ...extrasOf(prev), away: pushedOff(prev, snapshot) } : null)
      const later = (ms: number, job: () => void) => events.current.push(window.setTimeout(job, ms))
      if (acts.length > 0) {
        queued.current = true
        setStaging(true)
        if (acts[0]!.block) setMoving(true)
        if (!roll) setLanding(null)
        if (acts.some((a) => BREAKS.has(a.line.reason))) setStanding(prev.levels)
        setPurse(purseBefore(acts, prev, snapshot))
      }
      const at = arrivalMs(roll, reduced)
      if (roll) {
        flight.current = true
        playing.current = reduced ? null : { ...roll, start: performance.now() - (roll.dice ? skip : DICE_MS - (roll.wait ?? 0)) }
        setLanding(roll.move && roll.move.jump === null ? (roll.move.walk[roll.move.walk.length - 1] ?? null) : null)
        setNews(null)
        setMoving(true)
        // Giảm chuyển động thì xúc xắc và quân tới nơi ngay, không có gì để chờ; lá thì vẫn phải đọc.
        if (!reduced || roll.wait) setHeld(prev)
        if (roll.wait) {
          setFlipping(true)
          later(roll.wait, () => setFlipping(false))
        }
        if (roll.move?.ride && !reduced) setRiding(true)
        if (roll.dice && !reduced) {
          setOpen(false)
          setWatching(true)
          leaveDice.current = window.setTimeout(() => setWatching(false), DICE_MS - skip)
          reveal.current = window.setTimeout(() => setOpen(true), SHAKE_END_MS + OPEN_MS - skip)
        }
      }
      /** Diễn chuyện thứ `i`, xong thì tới chuyện sau; hết thì mới tới việc của lượt. */
      const perform = (i: number, waited = 0) => {
        const act = acts[i]
        if (!act) return settle()
        // Mới vào ván, rồng còn đang tải: đợi nó một chút, đừng để tiền về mà không ai thấy rồng (CN-37/AC-18).
        if (act.omen && omens.awaited(act.omen) && waited < COMING_MS) {
          setMoving(true)
          return later(COMING_STEP_MS, () => perform(i, waited + COMING_STEP_MS))
        }
        if (!act.block) setMoving(false)
        const now = performance.now()
        setExtras((was) => was && actExtras(was, act, prev, snapshot, now))
        if (act.line.reason === 'drift-in' || act.line.reason === 'wave') surf.at = now
        // Đảo đang chìm thì chưa ai tung được (CN-39).
        if (act.line.reason === 'sink' || act.line.reason === 'lift' || act.line.reason === 'hatch' || act.omen?.kind === 'feast') setMoving(true)
        const shown = act.omen ? omens.send(act.omen) : false
        // Vừa sang tab khác thì ở đây diễn không ai xem.
        if (document.hidden && act.omen?.kind === 'spray' && !act.omen.stay) gift.current = { at: now, line: act.line }
        // Rồng chưa lên tới nơi thì chuyện phải đợi nó; đang đứng đòi cống sẵn thì làm luôn.
        const rising = shown && act.omen && awaitsRise(act.omen) ? lake.rising * 1000 : 0
        // Rồng lặn thì nước dồn lên, một con sóng to vỗ quanh đảo.
        if (shown && (act.omen?.kind === 'spray' || rising >= POSED * 1000)) surf.at = now
        if (sound) play([...(act.sound ? [{ sound: act.sound, at: 0 }] : []), ...(shown && act.omen ? cueOf(act.omen) : [])])
        // Đĩa đang nhường chỗ cho rồng thì chưa xóc được: chờ rồng lặn xong (BR-CN37-05).
        if (shown && act.omen?.kind === 'spray') setMoving(true)
        if (shown && act.omen) {
          clearTimeout(showing.current)
          setShow(act.omen.kind)
          // Đòi cống thì đứng đó tới khi cả bàn góp xong.
          if (act.omen.kind !== 'demand') showing.current = window.setTimeout(endShow, SHOW_MS[act.omen.kind] + rising)
        }
        const tellAct = () => {
          if (!act.quiet) setNews(act.line)
          setTelling(!act.quiet)
        }
        const happen = () => {
          setPurse((was) => was && purseAfter(was, act, prev, snapshot))
          if (BREAKS.has(act.line.reason)) setStanding(null)
          if (act.line.reason === 'sink') setExtras((was) => was && { ...was, isle: 'broken' })
          if (act.line.reason === 'lift') setExtras((was) => was && { ...was, isle: 'sky', sky: { ...was.sky, side: snapshot.sky.side } })
          if (act.omen?.kind === 'feast') setExtras((was) => was && { ...was, isle: 'tet', day: snapshot.round })
          if (!act.open) tellAct()
        }
        // Không có cảnh để xem (bộ hình không có rồng, hay giảm chuyển động) thì chuyện xảy ra luôn.
        const cardOnly = !!act.omen && !shown && act.line.reason !== 'storm'
        const hit = cardOnly || reduced ? 0 : (act.hit ?? 0) + (act.hit ? rising : 0)
        if (act.push !== undefined) later(shown ? Math.max(0, act.push + rising - POSED * 1000 * Number(rising > 0)) : 0, () => setExtras((was) => was && { ...was, away: {} }))
        if (act.dawn !== undefined) later(cardOnly || reduced ? 0 : act.dawn, () => setExtras((was) => was && { ...was, day: snapshot.round }))
        if (act.open) tellAct()
        else if (hit > 0) setTelling(false)
        if (hit > 0) later(hit, happen)
        else happen()
        later(cardOnly ? (act.quiet ? 0 : CARD_ONLY_MS) : act.ms + rising - (hit === 0 ? (act.hit ?? 0) : 0), () => perform(i + 1))
      }
      const settle = () => {
        const rest = waiting.current
        waiting.current = []
        flight.current = false
        const now = last.current ?? snapshot
        const omen = rest.reduce((was, x) => x.omen ?? was, scene)
        setMoving(false)
        setRiding(false)
        setStaging(false)
        setPurse(null)
        queued.current = false
        setExtras(now.phase === 'playing' ? extrasOf(now) : null)
        if (sound) for (const x of rest) if (x.sounds.length > 0) play(x.sounds)
        const lines = [top, ...rest.map((x) => x.top)].filter((x) => x !== undefined)
        const tellNext = (i: number) => {
          const line = lines[i]
          if (!line) return setTelling(false)
          setNews(line)
          setTelling(true)
          // Đếm từ lúc thẻ hiện: máy đứng hình vài giây thì thẻ vẫn kịp thấy.
          later(i < lines.length - 1 ? TELL_NEXT_MS : TELL_MS, () => tellNext(i + 1))
        }
        // Không ai diễn thì không gầm, không chờ (BR-CN32-01).
        const shown = omen !== null && omens.send(omen)
        if (shown) {
          if (sound) play(cueOf(omen))
          clearTimeout(showing.current)
          setShow(omen.kind)
        }
        if (shown || snapshot.phase === 'ended')
          showing.current = window.setTimeout(snapshot.phase === 'ended' ? skipShow : endShow, shown ? SHOW_MS[omen.kind] : 0)
        if (lines.length > 0) tellNext(0)
        else later(TELL_MS, () => setTelling(false))
      }
      later(at, () => {
        setHeld(null)
        setFlipping(false)
        setRiding(false)
        perform(0)
      })
    }

    const react = reactions(prev, snapshot, roll, reduced)
    if (!react) return
    stopReaction()
    // Tới nơi còn nhặt vali, tóm trộm trước đã: tiền thuê bay sau khi diễn xong.
    const wait = react.at + (react.transfers.length > 0 ? acts.reduce((sum, a) => sum + (a.block ? a.ms : 0), 0) : 0)
    faces.current = [window.setTimeout(() => setReaction(react), wait), window.setTimeout(stopReaction, wait + REACTION_MS)]
  }, [snapshot, me, reduced, sound, stopReaction, stopEvents, endShow, skipShow])
  // Mở lại tab mà rồng vừa tặng tiền xong, chưa ai tung: diễn lại cho xem, xong mới tung được.
  useEffect(() => {
    const back = () => {
      const { at, line } = gift.current
      if (document.hidden || performance.now() - at > GIFT_KEEPS_MS) return
      gift.current.at = -Infinity
      const omen: Omen = { kind: 'spray' }
      if (!omens.send(omen)) return
      if (sound) play(cueOf(omen))
      surf.at = performance.now()
      setMoving(true)
      setShow('spray')
      setNews(line)
      setTelling(true)
      clearTimeout(showing.current)
      showing.current = window.setTimeout(endShow, SHOW_MS.spray)
      events.current.push(window.setTimeout(() => setMoving(false), SHOW_MS.spray), window.setTimeout(() => setTelling(false), SHOW_MS.spray))
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [sound, endShow])
  return { playing, reaction, moving, flipping, news, telling, landing, held, open, watching, riding, show, closed, skipShow, endShow, staging, extras, standing, purse }
}

/** Mình còn phải tung chọn thứ tự không: chưa có kết quả, và thuộc nhóm bằng tổng nếu đang có nhóm đó. */
function mustOrderRoll(snapshot: GameSnapshot, me: string | null) {
  const mine = me ? snapshot.players[me] : undefined
  if (!mine || mine.orderRoll > 0) return false
  const tieRunning = Object.values(snapshot.players).some((p) => p.mustReroll)
  return !tieRunning || mine.mustReroll
}

/** Chữ lớn báo tới lượt, hiện một nhịp rồi tan (YC-104). */
function Flash() {
  const [on, setOn] = useState(true)
  useEffect(() => {
    const timer = setTimeout(() => setOn(false), 1600)
    return () => clearTimeout(timer)
  }, [])
  return on ? (
    <p className="flash" role="status" data-testid="your-turn">
      Tới lượt bạn!
    </p>
  ) : null
}

/** Dòng đề nghị đang chờ (CN-09): ai đề nghị ai, đưa gì, lấy gì, còn bao lâu. */
function TradeOffer({
  snapshot,
  me,
  online,
  onAccept,
  onCounter,
  onDecline,
  onCancel,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onAccept: (id: string, how?: RentMercy) => void
  onCounter: (id: string) => void
  onDecline: (id: string) => void
  onCancel: (id: string) => void
}) {
  const t = snapshot.trade
  const seconds = useSecondsLeft(t.deadline, !!t.id)
  if (!t.id) return null
  if (t.kind) return <RequestNotice snapshot={snapshot} me={me} online={online} onAccept={onAccept} onCounter={onCounter} onDecline={onDecline} onCancel={onCancel} />
  return (
    <div className="notice">
      <p data-testid="trade-offer">
        {playerName(snapshot, t.from)} {t.counters > 0 ? 'trả giá với' : 'đề nghị'} {playerName(snapshot, t.to)}: đưa {sideText(t.giveTiles, t.giveCredits, t.giveCards, t.givePrices)} · lấy{' '}
        {sideText(t.getTiles, t.getCredits, t.getCards, t.getPrices)} · còn {seconds} giây
      </p>
      <p className="net" data-testid="offer-net">
        {netText(snapshot, me, offerOf(t))}
      </p>
      {me === t.to && (
        <>
          <button className="primary" disabled={!online} onClick={() => onAccept(t.id)} data-testid="accept-trade">
            Đồng ý
          </button>
          <div className="pair">
            {t.counters < TRADE_COUNTERS && (
              <button disabled={!online} onClick={() => onCounter(t.id)} data-testid="counter-trade">
                Trả giá
              </button>
            )}
            <button disabled={!online} onClick={() => onDecline(t.id)} data-testid="decline-trade">
              Từ chối
            </button>
          </div>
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

/** Hẹn giờ sóng to trong lúc ở bàn; `calm` tắt (đang diễn chuyện khác) thì đợi lượt sau. */
function useSurf(sound: boolean, calm: boolean) {
  const quiet = useRef(calm)
  useEffect(() => {
    quiet.current = calm
  })
  useEffect(() => {
    let timer = 0
    const wait = (first: boolean) => {
      timer = window.setTimeout(() => {
        if (!document.hidden && quiet.current) {
          surf.at = performance.now()
          if (sound) play([{ sound: 'wave', at: 0 }])
        }
        wait(false)
      }, surfWait(first))
    }
    wait(true)
    return () => clearTimeout(timer)
  }, [sound])
}

/** Bàn của một phòng: vào theo `target`, hiện lỗi vào phòng và link mời (CN-11). */
export default function Game({ target, name }: { target: GameTarget; name: string }) {
  const [selected, setSelected] = useState<number | null>(null)
  const [panel, setPanel] = useState<Panel | null>(null)
  /** Cách đang chọn trong thẻ mua, xây; việc khác thì về mặc định */
  const [picked, setPicked] = useState({ key: '', i: 0 })
  const [fair, setFair] = useState(-1)
  /** Đề nghị mình đang mở màn trả giá; đề nghị đóng hay hết giờ thì màn tự đóng (CN-34) */
  const [countering, setCountering] = useState('')
  const [sold, setSold] = useState<Sold>({})
  const [fitKey, setFitKey] = useState(0)
  const [compact, setCompact] = useState(false)
  const [measuring, setMeasuring] = useState<Measuring | null>(null)
  const [reduced, setReduced] = useReduceMotion()
  const [sound, setSound] = useSound()
  const [look, setLook] = useLook()
  const [graphics, nextGraphics] = useGraphics()
  const [slow, setSlow] = useState(false)
  const onSlow = useCallback(() => setSlow(true), [])
  const [chosenVoice, nextVoice] = useVoice()
  const voice = sound ? chosenVoice : 'off'
  const aloud = voice !== 'off'
  // Tắt tiếng hay rời ván thì ngừng nói ngay.
  useEffect(() => (aloud ? hush : undefined), [aloud])
  const [autoEnd, setAutoEnd] = useAutoEnd()
  const [copied, setCopied] = useState(false)
  const portrait = useScreen()
  const labels = useRef<HTMLDivElement>(null)
  const hud = useRef<HTMLDivElement>(null)
  // Chạm ô trên bàn thì thông tin ô phải hiện ra: đóng bảng đang mở.
  const choosing = useRef<readonly number[]>(NO_TILES)
  /** Đang mở bảng Đi ám: chạm ô thì đổi chỗ, bảng vẫn mở */
  const aiming = useRef(false)
  const selectOnBoard = useCallback((tile: number) => {
    if (aiming.current && choosing.current.includes(tile)) return setFair(tile)
    setPanel(null)
    // Đang chọn chỗ mở hội chợ: chạm ô của mình là chọn ô đó.
    if (choosing.current.includes(tile)) {
      setSelected(null)
      setFair(tile)
    } else setSelected(tile)
  }, [])
  const closeSheet = () => {
    setSelected(null)
    setPanel(null)
  }
  const toggle = (next: Panel) => {
    setSelected(null)
    setPanel((p) => (p === next ? null : next))
  }
  const onZoom = useCallback((zoom: number) => setCompact(zoom < COMPACT_ZOOM), [])
  const { status, snapshot: live, sessionId, lastResult, joinError, moved, pending, said, say, roomId, leave, hop, pickCharacter, setReady, startGame, newGame, requestPause, requestRemove, requestBot, answerVote, resume, surrender, orderRoll, roll, endTurn, buy, decline, build, skipBuild, takeOver, declineTakeOver, pickFestival, pickCard, goJail, refuseJail, payDebt, payJail, playCard, proposeTrade, counterTrade, askLoan, pointAt, rideTo, giveGift, offerTribute, haunt, pickIsle, pickTile, steer, climb, counterLoan, repayLoan, askExtend, begRent, acceptTrade, declineTrade, cancelTrade } =
    useGame(target, name)
  useTaunts(said, live, sessionId, voice)
  const { playing: playing3d, reaction, moving, flipping, news, telling, landing, held, open, watching, riding, show, closed, skipShow, endShow, staging, extras, standing, purse } = usePlayback(live, sessionId, reduced, sound)
  useSurf(sound, show === null && !staging)
  // Mọi thứ trên màn hình đọc từ đây; chỉ quân, xúc xắc và đồng hồ đọc thẳng `live`.
  const snapshot = useMemo(() => (held && live ? stagedOf(held, live, open) : live), [held, live, open])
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
  const seconds = useTurnClock(live)
  // Rồng đòi cống thì cả bàn cùng chọn, không theo lượt (CN-38).
  const paying = playing && snapshot.turnStep === 'tribute'
  const mustOffer = paying && !!sessionId && snapshot.tribute.seats.includes(sessionId) && !snapshot.tribute.chosen.includes(sessionId)
  // Có người rủ đổi cũng là đang chờ mình.
  const chooser = playing ? chooserOf(snapshot) : ''
  const shaping = playing && snapshot.turnStep === 'isle'
  const shaper = shaping && !paused && !!sessionId && chooser === sessionId
  const called = useCall(!playing || paused ? '' : shaping ? (shaper ? `dao${snapshot.round}` : '') : snapshot.trade.id && snapshot.trade.to === sessionId ? snapshot.trade.id : paying ? (mustOffer ? `cong${snapshot.round}` : '') : snapshot.turn === sessionId ? `${snapshot.round}` : '', sound)
  const enoughPlayers = !!snapshot && Object.keys(snapshot.players).length >= 2
  const canOrderRoll = !!snapshot && enoughPlayers && mustOrderRoll(snapshot, sessionId)
  const offerTile = snapshot ? myPosition(snapshot) : 0
  const mine = snapshot && sessionId ? snapshot.players[sessionId] : undefined
  const myPass = mine?.cards[0]
  const carried = mine ? bagCount(mine) : 0
  // Đang chơi: cấp nhà theo máy chủ (khoá chuỗi → số); trước ván: bàn trống, đang đo thì bàn đầy.
  // Mỗi lần nhận trạng thái là một đối tượng mới: giữ đối tượng cũ khi nội dung không đổi, bàn 3D khỏi dựng lại (CN-17/AC-17).
  const levels: Levels = useSame(
    inGame && snapshot
      ? Object.fromEntries(Object.entries(standing ?? snapshot.levels).map(([tile, level]) => [Number(tile), level]))
      : METER_ON
        ? FULL_LEVELS
        : NO_LEVELS,
  )

  // Việc mình đang phải quyết định; quân tới nơi rồi mới hiện thẻ.
  const acting = !!snapshot && !!sessionId && myTurn && !paused && !moving && !held && !shaping
  const decision = acting ? decisionOf(snapshot, sessionId) : null
  const credits = mine?.credits ?? 0
  const purses = snapshot && purse && !held ? { ...snapshot, players: Object.fromEntries(Object.entries(snapshot.players).map(([id, p]) => [id, { ...p, credits: purse[id] ?? p.credits }])) } : snapshot
  const best = decision ? Math.max(0, decision.choices.findLastIndex((c) => c.cost <= credits)) : 0
  const pick = decision && picked.key === decision.key ? picked.i : best
  const choice = decision?.choices[pick]
  // Quân tới nơi, chuyện dọc đường diễn xong rồi mới đòi.
  const inDebt = playing && !moving && !!sessionId && snapshot.debt.debtor === sessionId
  const sales = snapshot && inDebt ? salesOf(snapshot, sold) : []
  const raised = raisedBy(sales, snapshot?.round ?? 1)
  const lack = inDebt ? Math.max(0, snapshot.debt.amount - credits - raised) : 0
  useEffect(() => {
    if (!inDebt) setSold({})
  }, [inDebt])

  const [isle, setIsle] = useState<IslePick>('sky')
  const [steps, setSteps] = useState(0)
  const steering = acting && snapshot.turnStep === 'steer'
  const climbing = acting && snapshot.turnStep === 'climb'
  const locking = acting && (snapshot.turnStep === 'lock' || snapshot.turnStep === 'ladder')
  const choices = useSame(
    !acting ? NO_TILES : snapshot.turnStep === 'festival' ? festivalChoices(sessionId, snapshot.owners) : snapshot.turnStep === 'lock' ? lockChoices(sessionId, { owners: snapshot.owners, levels: snapshot.levels }) : snapshot.turnStep === 'ladder' ? STATIONS : NO_TILES,
  )
  // Cưỡi rồng thì tới ô nào cũng được, viền hết cả bàn chỉ thêm rối: chỉ viền ô đang chọn (CN-39).
  const rides = useSame(acting && snapshot.turnStep === 'ride' ? [...BOARD, ...RIFTS].map((t) => t.id).filter((id) => canRide(offerTile, id)) : NO_TILES)
  // Cháy túi rồi thì làm ma: mỗi vòng dời một lần, không cần tới lượt (CN-40).
  const ghostly = playing && !paused && !!mine && isGhost(mine)
  // Đọc thẳng `live`: vừa ám xong mà bàn còn đang diễn thì nút vẫn phải đổi ngay.
  const canHaunt = ghostly && !!live && !!sessionId && live.players[sessionId]?.hauntRound !== live.round
  const haunting = canHaunt && panel === 'haunt'
  useEffect(() => {
    if (!canHaunt) setPanel((p) => (p === 'haunt' ? null : p))
  }, [canHaunt])
  const spots = useSame(canHaunt ? hauntSpots(snapshot) : NO_TILES)
  const hauntPick = !haunting || spots.length === 0 ? -1 : spots.includes(fair) ? fair : spots[0]!
  useEffect(() => {
    aiming.current = haunting
    choosing.current = haunting ? spots : rides.length > 0 ? rides : choices
  }, [choices, rides, haunting, spots])
  // Mặc định là ô đang thu cao nhất.
  const fairRent = (tile: number) => (snapshot ? (rentOf({ tile, owners: snapshot.owners, levels: snapshot.levels, round: snapshot.round, festival: tile })?.rent ?? 0) : 0)
  const fairPick = choices.length === 0 ? -1 : choices.includes(fair) ? fair : locking ? choices[0]! : choices.reduce((a, b) => (fairRent(b) > fairRent(a) ? b : a))
  // Mặc định là ô chưa ai mua đắt nhất mà mình đủ tiền, hết ô thì về Lãnh Lương.
  const ridePick = rides.length === 0 ? -1 : rides.includes(fair) ? fair : rides.reduce((a, b) => (snapshot?.owners[String(b)] || (priceOf(b) ?? 0) > credits || (priceOf(b) ?? 0) <= (priceOf(a) ?? 0) ? a : b), 0)

  // Mặc định là bước đưa mình tới ô chưa ai mua đắt nhất mà đủ tiền, không có thì ô khỏi trả thuê.
  const steerWorth = (n: number) => {
    const tile = steerTo(snapshot!, sessionId!, n)
    const owner = snapshot!.owners[String(tile)]
    return owner ? (owner === sessionId ? 1 : -1) : (priceOf(tile) ?? 0) <= credits ? (priceOf(tile) ?? 0) : 0
  }
  const steerPick = !steering ? 0 : STEERS.includes(steps) ? steps : STEERS.reduce((a, b) => (steerWorth(b) > steerWorth(a) ? b : a))
  useEffect(() => {
    if (!steering) setSteps(0)
  }, [steering])

  // Bấm tung thì xúc xắc lắc ngay, mặt nào ngửa vẫn chờ máy chủ (CN-17/AC-14).
  const sent = pending === 'roll' || pending === 'orderRoll'
  const tossing = sent || !open

  // Camera (BR-CN25-02): việc đang diễn ra ở một ô thì phóng vào đó; nút góc phải đổi tay, tới việc kế tiếp thì về tự động.
  const deciding = playing && !moving && (snapshot.turnStep === 'buy' || snapshot.turnStep === 'build' || snapshot.turnStep === 'takeover')
  const spot = deciding ? offerTile : telling && news && AT_TILE.has(news.reason) ? news.tile : null
  // Màn ngang đã thấy rõ cả đảo: chỉ phóng khi có người đang mua, xây, mua lại.
  const event = playing && (!moving || staging) && (portrait || deciding) ? spot : null
  const [shot, setShot] = useState<'near' | 'far' | null>(null)
  useEffect(() => {
    // Quân dừng mà không có việc gì thì giữ góc người chơi vừa chọn.
    if (moving || event !== null) setShot(null)
  }, [event, moving])
  // Rồng lặn thì đứng xa xem cả đảo rung, sắp phá nước mới lại gần hồ.
  const atLake = show === 'spray' || show === 'demand' || show === 'snatch'
  const [closeIn, setCloseIn] = useState(false)
  // Hết góp cống mà không có cảnh thu (có người bỏ cuộc, lỡ trạng thái): rồng thôi đòi, lặn về.
  useEffect(() => {
    if (show !== 'demand' || paying || staging) return
    // Đợi một nhịp: cảnh thu tiền bắt đầu ngay sau lần vẽ này thì thôi.
    const timer = window.setTimeout(() => {
      omens.send({ kind: 'calm' })
      endShow()
    }, 200)
    return () => clearTimeout(timer)
  }, [show, paying, staging, endShow])
  useEffect(() => {
    if (!atLake) return
    const timer = window.setTimeout(() => setCloseIn(true), CLOSE_IN * 1000)
    return () => {
      clearTimeout(timer)
      setCloseIn(false)
    }
  }, [atLake])
  // Đang xóc thì điện thoại phóng vào đĩa, mở cốc xong lùi ra xem quân đi.
  const focus = (sent || watching) && !reduced && !lobby ? (portrait ? DICE_SPOT : null) : show === 'coil' ? LIGHTHOUSE_SPOT : show === 'sink' ? SINK_SPOT : show === 'lift' ? LIFT_SPOT : show === 'hatch' ? NEST_SPOT : atLake && closeIn ? LAKE_SPOT : atLake || riding || show === 'roar' || show === 'dive' || show === 'storm' || show === 'fly' || show === 'rear' || show === 'feed' || show === 'perch' || show === 'feast' || show === 'day' || show === 'lanterns' || show === 'new-year' || shot === 'far' ? null : shot === 'near' ? (mine?.position ?? 0) : event
  const switchView = () => {
    setShot(focus === null ? 'near' : 'far')
    setFitKey((n) => n + 1)
  }
  /** Máy tính hay tự xoay bàn: đưa về toàn bàn, góc ban đầu. */
  const resetView = () => {
    setShot('far')
    setFitKey((n) => n + 1)
  }

  /** Đo xong hay dừng thì đưa góc nhìn về như cũ: lúc đo bàn tự xoay. */
  const measure = (next: Measuring | null) => {
    setMeasuring(next)
    if (!next) setFitKey((n) => n + 1)
  }

  // Hết việc thì lượt tự kết thúc; mở bảng hay chạm ô xem thì chờ người chơi đóng lại (YC-105).
  const ending = acting && online && autoEnd && snapshot.turnStep === 'end' && !tradePending && panel === null && selected === null && pending !== 'endTurn'
  const finish = useRef(endTurn)
  useEffect(() => {
    finish.current = endTurn
  })
  useEffect(() => {
    if (!ending) return
    const timer = setTimeout(() => finish.current(), AUTO_END_MS)
    return () => clearTimeout(timer)
  }, [ending])

  const joined = !!snapshot
  useEffect(() => {
    if (joined) markInteractive()
  }, [joined])

  const canTrade = !!snapshot && myTurn && !held && !tradePending && ['roll', 'end', 'debt'].includes(snapshot.turnStep)
  const trading = panel === 'trade' && canTrade
  /** Đang ra điều kiện khác cho lời hỏi vay (CN-35) */
  const counterLoanOpen = tradePending && snapshot.trade.kind === 'loan' && snapshot.trade.id === countering && snapshot.trade.to === sessionId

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
  const sheet = panel !== null || selected !== null
  // Màn phủ của người tới lượt: chọn lá, rồi lá lật ra; hay cai ngục tới bắt.
  const flipped = flipping && live?.lastCard.player === sessionId ? live.lastCard : null
  const stood = BOARD[offerTile]
  const deck = acting && snapshot.turnStep === 'card' && stood?.kind === 'event' ? stood.deck : null
  const arrested = acting && snapshot.turnStep === 'arrest'
  const pointing = acting && (snapshot.turnStep === 'point' || snapshot.turnStep === 'blow' || snapshot.turnStep === 'swap' || snapshot.turnStep === 'comet')
  const picking = shaper && !staging && !moving && !held
  const canGift = playing && !paused && !!mine && !mine.bankrupt && !inDebt
  const offering = paying && !paused && !staging
  const mustAct = !!decision || offering || pointing || !!deck || arrested || choices.length > 0 || rides.length > 0 || steering || climbing || picking || inDebt
  const spinning = tossing || watching
  const opened = watching && open
  // Quân đi xong mới tổng kết; mất mạng thì trả lại khung thường để có nút vào lại.
  const finished = ended && !spinning && !moving && closed && status !== 'offline'
  const points = snapshot ? snapshot.lastRoll.reduce((a, b) => a + b, 0) : 0
  const revealing = telling && !!snapshot && !!news && !sheet && (news.reason === 'tribute' || news.reason === 'snatch')
  const showTold = telling && !!snapshot && !!news && !sheet && (!mustAct || (news.reason === 'trade' && inDebt)) && canTell(snapshot, sessionId, news)
  const lost = acting && !!mine?.signalLost && snapshot.turnStep === 'roll'

  /** Nút chính ở góc phải dưới: lúc nào cũng có đúng một việc. */
  const action = (): { label: string; id: string; off?: boolean; busy?: boolean; run?: () => void } => {
    if (!snapshot) return { label: '', id: 'roll', off: true }
    if (show === 'coil') return { label: 'Xem kết quả', id: 'see-result', run: skipShow }
    if (ended) return { label: 'Chơi ván mới', id: 'new-game', run: newGame }
    if (snapshot.phase === 'order')
      return {
        label: !enoughPlayers ? 'Chờ thêm người' : tossing || moving ? 'Đang xóc' : canOrderRoll ? 'Tung chọn thứ tự' : 'Đã tung, chờ người khác',
        id: 'order-roll',
        off: !canOrderRoll || tossing || moving,
        run: orderRoll,
      }
    if (ghostly) {
      if (!canHaunt) return { label: 'Chờ vòng sau', id: 'haunt', off: true }
      // Đang xem một ô ám được thì ám luôn ô đó, khỏi mở bảng.
      const aim = haunting ? hauntPick : panel === null && selected !== null && spots.includes(selected) ? selected : -1
      if (aim < 0) return { label: 'Đi ám', id: 'haunt', run: () => { setSelected(null); setFair(-1); setPanel('haunt') } }
      return { label: `Ám ${tileName(aim)}`, id: 'haunt-here', busy: pending === 'haunt', run: () => { haunt(aim); closeSheet() } }
    }
    if (paying) return offering && sheet ? { label: 'Quay lại', id: 'back', run: closeSheet } : { label: mustOffer ? (staging ? 'Chờ chút' : 'Chọn mức góp') : 'Chờ cả xóm góp', id: 'roll', off: true }
    if (shaping) {
      if (!picking) return { label: shaper ? 'Chờ chút' : `Chờ ${chooser ? playerName(snapshot, chooser) : 'máy'} chọn`, id: 'roll', off: true }
      return sheet ? { label: 'Quay lại', id: 'back', run: closeSheet } : { label: ISLE_GO[isle], id: 'pick-isle', busy: pending === 'pickIsle', run: () => pickIsle(isle) }
    }
    if (!myTurn) return { label: `Chờ ${playerName(snapshot, snapshot.turn)}`, id: 'roll', off: true }
    if (tossing) return { label: 'Đang xóc', id: 'roll', off: true }
    if (watching || moving) return { label: landing === null ? 'Chờ chút' : `Đi ${points} ô`, id: 'roll', off: true }
    if (snapshot.turnStep === 'card') return { label: 'Chọn một lá', id: 'roll', off: true }
    if (pointing) return sheet ? { label: 'Quay lại', id: 'back', run: closeSheet } : { label: 'Chọn một người', id: 'roll', off: true }
    if (snapshot.turnStep === 'arrest') return { label: 'Cai ngục đang chờ', id: 'roll', off: true }
    if (mustAct && sheet) return { label: 'Quay lại', id: 'back', run: closeSheet }
    if (inDebt) {
      const to = snapshot.debt.creditor ? ` ${playerName(snapshot, snapshot.debt.creditor)}` : ''
      return lack > 0
        ? { label: `Thiếu ${cr(lack)}`, id: 'pay-debt', off: true }
        : { label: `Trả${to} ${cr(snapshot.debt.amount)}`, id: 'pay-debt', off: tradePending, busy: pending === 'payDebt', run: () => payDebt(sales) }
    }
    if (rides.length > 0) return { label: `Bay tới ${tileName(ridePick)}`, id: 'ride-to', busy: pending === 'rideTo', run: () => rideTo(ridePick) }
    if (steering) return { label: `Đi ${steerPick} ô`, id: 'steer', busy: pending === 'steer', run: () => steer(steerPick) }
    if (climbing) return { label: 'Lên vòng sen', id: 'climb-up', busy: pending === 'climb', run: () => climb(true) }
    if (locking) return { label: `${snapshot.turnStep === 'lock' ? 'Khóa' : 'Xuống'} ${tileName(fairPick)}`, id: 'pick-tile', busy: pending === 'pickTile', run: () => pickTile(fairPick) }
    if (choices.length > 0) return { label: 'Mở hội chợ ở đây', id: 'pick-festival', busy: pending === 'pickFestival', run: () => pickFestival(fairPick) }
    if (decision && choice) {
      const id = decision.kind
      if (choice.cost > credits) return { label: 'Không đủ CR', id, off: true }
      const run = id === 'buy' ? () => buy(pick === 1 ? 1 : 0) : id === 'build' ? () => build(decision.tile, pick === 1 ? 2 : 1) : takeOver
      return { label: `${choice.act} ${cr(choice.cost)}`, id, busy: pending === (id === 'takeover' ? 'takeOver' : id), run }
    }
    if (snapshot.turnStep === 'end') return { label: 'Kết thúc lượt', id: 'end-turn', off: tradePending, busy: pending === 'endTurn', run: endTurn }
    return {
      label: lost ? `Tung tìm đôi (${(mine?.signalTries ?? 0) + 1}/${MAX_SIGNAL_TRIES})` : 'Tung xúc xắc',
      id: 'roll',
      off: snapshot.turnStep !== 'roll' || tradePending,
      run: () => {
        closeSheet()
        roll()
      },
    }
  }
  const main = action()
  const tip: TipId | null = !playing || paused || spinning || moving || lost ? null : inDebt ? 'debt' : (decision?.kind ?? (myTurn ? (snapshot?.turnStep === 'roll' ? 'roll' : null) : canHaunt ? 'ghost' : mine && !mine.bankrupt ? 'look' : null))
  /** Nút phụ bên trái nút chính: bỏ qua, hay chọn lại từ đầu. */
  const skip = !mustAct || sheet || offering
    ? null
    : inDebt
      ? { label: 'Làm lại', id: 'reset-debt', run: () => setSold({}) }
      : climbing
        ? { label: 'Ở lại bến', id: 'climb-stay', run: () => climb(false) }
      : decision
        ? {
            label: decision.skip,
            id: { buy: 'decline', build: 'skip-build', takeover: 'decline-takeover' }[decision.kind],
            run: { buy: decline, build: skipBuild, takeover: declineTakeOver }[decision.kind],
          }
        : null
  const waitingFor = snapshot && playing && !myTurn && !shaping && !moving && !paused ? { buy: `mua ${tileName(offerTile)} không`, build: `xây ở ${tileName(offerTile)}`, takeover: `mua lại ${tileName(offerTile)} không`, card: `chọn lá ${tileName(offerTile)} nào`, arrest: 'cách cãi cai ngục', point: 'chỉ mặt ai', blow: 'thổi ai lùi 3 ô', swap: 'đổi chỗ với ai', isle: '', steer: 'đi mấy ô', lock: 'khóa ô nào', comet: 'kéo ai về', ladder: 'xuống bến nào', climb: 'lên vòng sen không', ride: 'cưỡi rồng tới đâu', festival: '', roll: '', end: '', debt: '', tribute: '' }[snapshot.turnStep] : ''

  const inviteLink = roomId ? `${location.origin}/?room=${roomId}` : ''
  const switches = (
    <>
      <button aria-pressed={sound} onClick={() => { if (sound) silence(); setSound(!sound) }} data-testid="sound">
        Âm thanh <b>{sound ? 'Bật' : 'Tắt'}</b>
      </button>
      <button aria-pressed={aloud} disabled={!sound} onClick={nextVoice} data-testid="voice">
        Giọng nói <b>{{ near: 'Ngồi cạnh nhau', far: 'Chơi từ xa', off: 'Tắt' }[voice]}</b>
      </button>
      <button aria-pressed={reduced} onClick={() => setReduced(!reduced)} data-testid="reduce-motion">
        Giảm chuyển động <b>{reduced ? 'Bật' : 'Tắt'}</b>
      </button>
      <button aria-pressed={autoEnd} onClick={() => setAutoEnd(!autoEnd)} data-testid="auto-end">
        Tự kết thúc lượt <b>{autoEnd ? 'Bật' : 'Tắt'}</b>
      </button>
      <button onClick={() => { setSlow(false); nextGraphics() }} data-testid="graphics">
        Đồ họa <b>{{ 2: 'Cao', 1: 'Vừa', 0: 'Thấp' }[graphics]}</b>
      </button>
      <button onClick={() => setLook(look === 'v2' ? 'v1' : 'v2')} data-testid="look">
        Hình ảnh <b>{look === 'v2' ? 'Hình mới' : 'Hình cũ, nhẹ máy'}</b>
      </button>
    </>
  )

  const panelHead = (title: string) => (
    <div className="head">
      <h2>{title}</h2>
      <button className="close" aria-label="Đóng bảng" onClick={() => setPanel(null)} data-testid="close-panel">
        <Icon name="close" size={22} />
      </button>
    </div>
  )

  return (
    <div className={reduced ? 'app still' : 'app'}>
      <div className="board">
        {/* Đổi bộ hình là dựng khung vẽ mới; ván vẫn chạy. */}
        <BoardFrame
          key={look}
          look={look}
          levels={levels}
          selected={selected ?? spot ?? (fairPick >= 0 ? fairPick : ridePick >= 0 ? ridePick : hauntPick >= 0 ? hauntPick : null)}
          choices={choices}
          live={inGame}
          reduced={reduced || finished}
          onSelect={selectOnBoard}
          snapshot={live}
          shown={snapshot}
          me={sessionId}
          extras={extras}
          playing={playing3d}
          tossing={sent && !reduced}
          labels={labels}
          fitKey={fitKey}
          focus={focus}
          compact={compact}
          onZoom={onZoom}
          measuring={measuring}
          graphics={graphics}
          onSlow={onSlow}
        />
        <LabelLayer layer={labels} isle={extras?.isle ?? snapshot?.isle ?? ''} />
        {METER_ON && <MeterPanel measuring={measuring} onMeasure={measure} levels={levels} />}
      </div>

      {/* Chữ trạng thái cho trình đọc màn hình; mất mạng thì có dòng cảnh báo riêng ở thẻ đáy. */}
      <div className="sr" aria-live="polite">
        <p data-testid="status">{STATUS_TEXT[status]}</p>
        {snapshot && <p data-testid="phase">{lobby ? 'Phòng chờ' : playing ? 'Đang chơi' : ended ? 'Ván đã kết thúc' : 'Đang chọn người đi trước'}</p>}
        {lobby && <p data-testid="invite-link">{inviteLink}</p>}
      </div>
      {/* Việc gần nhất từng loại, đủ lý do (BR-08), cho trình đọc màn hình. */}
      {snapshot && inGame && (
        <div className="sr">
          {snapshot.lastRent.tile >= 0 && <p data-testid="last-rent">{rentText(snapshot)}</p>}
          {snapshot.lastSignal.player && <p data-testid="last-signal">{signalText(snapshot)}</p>}
          {snapshot.lastCard.player && <p data-testid="last-card">{cardText(snapshot)}</p>}
          {snapshot.lastFee.player && <p data-testid="last-fee">{feeText(snapshot)}</p>}
          {snapshot.lastBankrupt.player && <p data-testid="last-bankrupt">{bankruptText(snapshot)}</p>}
          {snapshot.lastTrade.result && <p data-testid="last-trade">{lastTradeText(snapshot)}</p>}
        </div>
      )}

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
          onStart={startGame}
          onLeave={() => void goHome(leave)}
          onHop={async (code) => {
            const error = await hop(code)
            if (error === 'offline' || error === 'auth-failed') return 'Chưa vào được, thử lại nhé'
            if (error) return JOIN_ERROR_TEXT[error]
            location.assign(pageUrl({ room: code }))
            return null
          }}
        />
      )}

      {snapshot && finished && (
        <EndScreen rows={endRows(snapshot, sessionId)} round={snapshot.round} voice={voice} online={online && !!mine} onAgain={newGame} onHome={() => void goHome(leave)} />
      )}

      {snapshot && !lobby && !finished && (
        <div className="hud" ref={hud}>
          <Rivals snapshot={purses ?? snapshot} me={sessionId} reaction={reaction} reduced={reduced} said={said} />
          <div className="status">
            {playing && <RoundPill round={snapshot.round} isle={snapshot.isle} />}
            {seconds !== null && !spinning && !moving && !(paying && staging) && (playing || snapshot.phase === 'order') && <Clock seconds={seconds} who={(shaping ? shaper : paying ? mustOffer : playing ? myTurn : canOrderRoll) ? 'Bạn' : shaping ? playerName(snapshot, chooser) : paying ? 'Cả xóm' : playing ? playerName(snapshot, snapshot.turn) : 'Mọi người'} />}
            {playing && mine && !mine.bankrupt && !inDebt && sessionId && <DueNote snapshot={snapshot} me={sessionId} onOpen={() => toggle('loan')} />}
          </div>
          {myTurn && !paying && !shaping && !!called && !staging && !revealing && <Flash key={called} />}
          <button className="tool menu-button" aria-label="Tuỳ chọn" aria-pressed={panel === 'menu'} onClick={() => toggle('menu')} data-testid="tab-menu">
            <Icon name="menu" size={22} />
          </button>
          {!spinning && (
            <button className="tool zoom-button" aria-label={focus === null ? 'Về ô đang đứng' : 'Xem toàn bàn'} onClick={switchView} data-testid="fit-board">
              <Icon name={focus === null ? 'zoomIn' : 'view'} size={22} />
            </button>
          )}

          {mine && !mine.bankrupt && (
            <button className="tool say-button" aria-label="Trêu cả bàn" aria-pressed={panel === 'say'} onClick={() => toggle('say')} data-testid="tab-say">
              <Icon name="say" size={22} />
            </button>
          )}
          {playing && mine && !mine.bankrupt && (
            <button className="tool bag-button" aria-label={carried > 0 ? `Balo, đang giữ ${carried} món` : 'Balo'} aria-pressed={panel === 'bag'} onClick={() => toggle('bag')} data-testid="tab-bag">
              <Icon name="bag" size={22} />
              {carried > 0 && <b data-testid="bag-count">{carried}</b>}
            </button>
          )}

          <aside className="deck">
            {playing && opened && (
              <p className="sum" role="status">
                {snapshot.lastRoll.join(' + ')} = {points}
              </p>
            )}
            {/* Đang đi mà không biết tới đâu (ra tù, bị tóm) thì im, kẻo đọc lại câu rủ tung. */}
            {sessionId && mine && !(held && open && myTurn && landing === null) && (
              <Speaker snapshot={snapshot} me={sessionId} news={news} toss={!myTurn || !playing || !(spinning || held) ? null : tossing ? { open: false } : landing === null ? null : { open: true, points, tile: landing }} quiet={sheet || mustAct || !!flipped || showTold || revealing} voice={voice} />
            )}

            {/* Mọi thứ đang chờ người chơi trả lời, thấy ở mọi bảng (BR-CN25-03). */}
            <div className="urgent" data-testid="actions">
              {!connected && <p className="warn">{STATUS_TEXT[status]}</p>}
              {status === 'offline' && roomId && (
                <button className="primary" data-testid="rejoin" onClick={() => location.reload()}>
                  Vào lại ván
                </button>
              )}
              {playing && paused && (
                <PauseBanner snapshot={snapshot} me={sessionId} online={connected} onResume={resume} onRemove={requestRemove} onBot={requestBot} />
              )}
              {playing && <BotBanner snapshot={snapshot} me={sessionId} online={connected} onRemove={requestRemove} />}
              {playing && <VotePanel snapshot={snapshot} me={sessionId} online={connected} onAnswer={answerVote} />}
              {playing && mine?.idle && !mine.bankrupt && <p data-testid="slept">Bạn vừa ngủ gật nên máy đánh giùm một nước.</p>}
              {playing && !moving && snapshot.debt.debtor && !inDebt && <p className="debt" data-testid="debt">{debtText(snapshot, sessionId)}</p>}
              {playing && !paused && !counterLoanOpen && (
                <TradeOffer
                  snapshot={snapshot}
                  me={sessionId}
                  online={online}
                  onAccept={acceptTrade}
                  onCounter={setCountering}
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
              {waitingFor && (
                <p>
                  {playerName(snapshot, snapshot.turn)} đang tính {waitingFor}
                </p>
              )}
              {shaping && !shaper && !moving && !paused && <p data-testid="isle-wait">{chooser ? playerName(snapshot, chooser) : 'Máy'} đang chọn kiểu bàn</p>}
              {playing && !myTurn && !moving && !paused && snapshot.turnStep === 'festival' && <p data-testid="festival-wait">{playerName(snapshot, snapshot.turn)} đang chọn chỗ mở hội chợ</p>}
            </div>

            {revealing && <TributeReveal key={news.seq} snapshot={snapshot} me={sessionId} />}
            {!sheet && offering && <TributePanel snapshot={snapshot} me={sessionId} busy={!online || pending === 'offerTribute'} onOffer={offerTribute} />}
            {showTold && news && <ToldCard key={news.seq} snapshot={snapshot} me={sessionId} news={news} />}
            {panel === null && selected !== null && <TileInfoCard snapshot={snapshot} me={sessionId} id={selected} onClose={() => setSelected(null)} />}
            {!sheet && decision && <DecisionCard key={decision.key} decision={decision} pick={pick} credits={credits} onPick={(i) => setPicked({ key: decision.key, i })} />}
            {!sheet && picking && <IslePanel pick={isle} onPick={setIsle} />}
            {!sheet && sessionId && steering && <SteerPanel snapshot={snapshot} me={sessionId} pick={steerPick} onPick={setSteps} />}
            {!sheet && climbing && <ClimbPanel />}
            {!sheet && locking && choices.length > 0 && <TilePick snapshot={snapshot} tiles={choices} pick={fairPick} onPick={setFair} />}
            {!sheet && sessionId && choices.length > 0 && !locking && <FestivalPanel snapshot={snapshot} me={sessionId} tiles={choices} pick={fairPick} onPick={setFair} />}
            {!sheet && sessionId && rides.length > 0 && <RidePanel snapshot={snapshot} me={sessionId} tiles={rides} pick={ridePick} onPick={setFair} />}
            {!sheet && sessionId && pointing && <PointPanel snapshot={snapshot} me={sessionId} busy={!online || pending === 'pointAt'} onPoint={pointAt} />}
            {!sheet && sessionId && inDebt && !moving && !held && <DebtPanel snapshot={snapshot} me={sessionId} sold={sold} online={online} onSell={(tile) => setSold((was) => ({ ...was, [tile]: (was[tile] ?? 0) + 1 }))} onBeg={begRent} onExtend={askExtend} onBorrow={() => toggle('loan')} onGiveUp={() => payDebt([])} />}

            {inGame && panel === 'trade' && !trading && (
              <section className="card sheet">
                {panelHead('Giao dịch')}
                <p className="intro">{tradePending ? 'Đang có một đề nghị chờ trả lời.' : 'Tới lượt bạn mới rủ đổi được. Giờ cứ ngồi tính kèo đi đã.'}</p>
              </section>
            )}
            {counterLoanOpen && sessionId && (
              <section className="card sheet" aria-label="Ra điều kiện" data-testid="panel-counter-loan">
                <div className="head">
                  <h2>{snapshot.trade.borrower === sessionId ? `Vay của ${playerName(snapshot, snapshot.trade.from)}` : `Cho ${playerName(snapshot, snapshot.trade.from)} vay`}</h2>
                  <button className="close" aria-label="Đóng bảng" onClick={() => setCountering('')}>
                    <Icon name="close" size={22} />
                  </button>
                </div>
                <LoanForm
                  key={countering}
                  snapshot={snapshot}
                  me={sessionId}
                  online={online}
                  counter={snapshot.trade}
                  onSend={(_, terms) => {
                    counterLoan(countering, terms)
                    setCountering('')
                  }}
                />
              </section>
            )}
            {inGame && panel === 'loan' && sessionId && (
              <section className="card sheet" aria-label="Vay nợ" data-testid="panel-loan">
                {panelHead('Vay nợ')}
                <LoanPanel
                  snapshot={snapshot}
                  me={sessionId}
                  online={online}
                  canAsk={canTrade}
                  onAsk={(to, terms) => {
                    askLoan(to, terms)
                    setPanel(null)
                  }}
                  onRepay={repayLoan}
                  onExtend={(id) => {
                    askExtend(id)
                    setPanel(null)
                  }}
                />
              </section>
            )}
            {inGame && panel === 'land' && sessionId && (
              <section className="card sheet" aria-label="Đất của tôi" data-testid="panel-land">
                {panelHead('Đất của tôi')}
                <LandPanel snapshot={snapshot} me={sessionId} />
              </section>
            )}
            {playing && panel === 'bag' && sessionId && mine && (
              <section className="card sheet" aria-label="Balo" data-testid="panel-bag">
                {panelHead('Balo')}
                <BagPanel
                  snapshot={snapshot}
                  me={sessionId}
                  onUse={
                    lost && !spinning && online && myPass
                      ? () => {
                          playCard(myPass)
                          setPanel(null)
                        }
                      : undefined
                  }
                />
              </section>
            )}
            {haunting && <HauntPanel snapshot={snapshot} tiles={spots} pick={hauntPick} onPick={setFair} onClose={() => setPanel(null)} />}
            {inGame && panel === 'log' && (
              <section className="card sheet" aria-label="Nhật ký" data-testid="panel-log">
                {panelHead('Nhật ký')}
                <LogPanel snapshot={snapshot} me={sessionId} />
              </section>
            )}
            {panel === 'say' && mine && (
              <section className="card sheet" aria-label="Trêu cả bàn" data-testid="panel-say">
                {panelHead('Trêu cả bàn')}
                <SayPanel
                  character={mine.character}
                  onSay={(line) => {
                    say(line)
                    setPanel(null)
                  }}
                />
                {canGift && (
                  <button className="give-gift" onClick={() => setPanel('gift')} data-testid="open-gift">
                    Lì xì cho ai đó
                  </button>
                )}
              </section>
            )}
            {panel === 'gift' && canGift && sessionId && (
              <section className="card sheet" aria-label="Lì xì" data-testid="panel-gift">
                {panelHead('Lì xì')}
                <GiftPanel
                  snapshot={snapshot}
                  me={sessionId}
                  online={online}
                  onGive={(to, amount, line) => {
                    giveGift(to, amount, line)
                    setPanel(null)
                  }}
                />
              </section>
            )}
            {panel === 'menu' && (
              <section className="card sheet menu" data-testid="panel-menu">
                {panelHead('Tuỳ chọn')}
                <RulesButton className="" />
                {switches}
                {!portrait && (
                  <button onClick={resetView} data-testid="reset-view">
                    Xem toàn bàn
                  </button>
                )}
                {inDebt && (
                  <button onClick={() => toggle('trade')} data-testid="debt-trade">
                    Giao dịch để có tiền
                  </button>
                )}
                <TileSelect
                  isle={snapshot.isle}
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
                {playing && mine && !mine.bankrupt && (
                  <LeaveControls online={connected} canPause={snapshot.pause.reason !== 'saved' && !snapshot.vote.id} onPause={requestPause} onSurrender={surrender} />
                )}
                <button data-testid="go-home" onClick={() => void goHome(leave)}>
                  Về màn đầu <b>Vẫn giữ ghế</b>
                </button>
              </section>
            )}

            {!sheet && !paying && <Tip id={tip} slow={slow} />}
            {inGame && !sheet && !mustAct && !spinning && !lost && (
              <nav className="tools">
                {NAV.map(([id, label]) => (
                  <button key={id} onClick={() => toggle(id)} data-testid={`tab-${id}`}>
                    {label}
                  </button>
                ))}
              </nav>
            )}
            {lost && !spinning && (
              <div className="tools">
                <button disabled={!online || credits < SIGNAL_FEE} onClick={payJail} aria-busy={pending === 'payJail'} data-testid="pay-signal">
                  Trả {cr(SIGNAL_FEE)}
                </button>
                {myPass && (
                  <button disabled={!online} onClick={() => playCard(myPass)} data-testid="use-card">
                    Dùng {PASS_NAME}
                  </button>
                )}
                <button onClick={() => toggle('land')} data-testid="tab-land">
                  Đất của tôi
                </button>
              </div>
            )}
            <div className="moves">
              {sessionId && mine && <Mine snapshot={snapshot} me={sessionId} credits={(inDebt ? credits : (purses?.players[sessionId]?.credits ?? credits)) + raised} tossing={tossing} reaction={reaction} said={said} />}
              {skip && (
                <button className="soft" disabled={!online} onClick={skip.run} aria-busy={skip.id !== 'reset-debt' && pending !== null && pending === { decline: 'decline', 'skip-build': 'skipBuild', 'decline-takeover': 'declineTakeOver' }[skip.id]} data-testid={skip.id}>
                  {skip.label}
                </button>
              )}
              <button className={ending && main.id === 'end-turn' ? 'primary ending' : 'primary'} disabled={!online || main.off} onClick={main.run} aria-busy={main.busy} data-testid={main.id}>
                {main.label}
              </button>
            </div>
          </aside>
          {connected && sessionId && arrested && <Arrest snapshot={snapshot} me={sessionId} busy={pending !== null} aloud={aloud} onGo={goJail} onRefuse={refuseJail} />}
          {connected && (deck || flipped) && <PickCard deck={deck ?? 'hen-xui'} flipped={flipped} busy={pending !== null} still={reduced} onPick={pickCard} />}
          {reaction && !reduced && <FlyingMoney reaction={reaction} area={hud} />}
        </div>
      )}

      {snapshot && trading && sessionId && <Trade snapshot={snapshot} me={sessionId} online={online} portrait={portrait} onPropose={proposeTrade} onClose={() => setPanel(null)} />}
      {snapshot && tradePending && snapshot.trade.kind === '' && snapshot.trade.id === countering && snapshot.trade.to === sessionId && !snapshot.pause.reason && (
        <Trade key={countering} snapshot={snapshot} me={sessionId} online={online} portrait={portrait} counter={snapshot.trade} onPropose={(offer) => counterTrade(countering, offer)} onClose={() => setCountering('')} />
      )}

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
