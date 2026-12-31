import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { BLESS_END, BLESS_GIFT, BOARD, CARDS, DRIFTS, EGG_CRACKS, GROWN_ROUND, HATCHLING_FOOD, HOTEL_LEVEL, LANTERN_GIFT, MAX_SIGNAL_TRIES, NEW_YEAR_GIFT, OFFERING, RENT_STEPS, SALARY, SINK_ROUND, buildCostOf, isFlooded, levelOf, pieceAt, rentFactor, riftOf, tetDay, type CardEffect, type Isle } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import bao from './assets/nhan-vat/bao.svg?url'
import den from './assets/nhan-vat/den.svg?url'
import lan from './assets/nhan-vat/lan.svg?url'
import loc from './assets/nhan-vat/loc.svg?url'
import rong from './assets/nhan-vat/rong.svg?url'
import trom from './assets/nhan-vat/trom.svg?url'
import vali from './assets/nhan-vat/vali.svg?url'
import { isGhost } from './board/acts'
import { DISTRICT_NAME } from './board/layout'
import { rentAt } from './Decide'
import { signed, type LogLine } from './LogPanel'
import { restingMood, type Mood, type Reaction } from './moods'
import { Portrait } from './Portrait'
import { CUT_TEXT, cr, floodedTiles, isTreat, PASS_NAME, cardOutcome, levelText, orderNote, ownedBy, playerName, tileName } from './text'
import { GIFT_SAYS, SAID_MS, SAYS } from './says'
import { sayOnce } from './talk'
import { dayNote, dayTitle, driftBad, driftGot, driftItem, driftTitle, roundName } from './tetText'
import type { VoiceMode } from './settings'
import { situation, utterance, voiced, type Toss } from './voice'

const ICONS = {
  trade: 'M4 8h13l-4-4M20 16H7l4 4',
  view: 'M12 4 21 9l-9 5-9-5zM3 14l9 5 9-5',
  zoomIn: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5M8 11h6M11 8v6',
  menu: 'M5 7h14M5 12h14M5 17h14',
  close: 'M6 6l12 12M18 6 6 18',
  bag: 'M9 6V5a3 3 0 0 1 6 0v1M5 12a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 21v-5h6v5M9 11h6',
  say: 'M5 5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 10.5h.01M12 10.5h.01M16 10.5h.01',
}

export function Icon({ name, size = 24 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  )
}

function Cash({ snapshot, id, credits }: { snapshot: GameSnapshot; id: string; credits?: number }) {
  const p = snapshot.players[id]!
  return (
    <>
      <span className="cash" data-testid="position">
        <span className="sr">ô {String(p.position).padStart(2, '0')} · </span>
        {(credits ?? p.credits).toLocaleString('vi-VN')}
        <span className="sr"> CR</span>
      </span>
      <span className="sr" data-testid="owned">
        {ownedBy(snapshot, id).join(', ')}
      </span>
    </>
  )
}

/** Tình trạng cần biết của một người, thay chữ tên trên thẻ; rỗng là bình thường. */
function note(snapshot: GameSnapshot, id: string) {
  const p = snapshot.players[id]!
  if (snapshot.phase === 'order') return orderNote(p).replace(/^ · /, '')
  if (snapshot.phase === 'playing' && isGhost(p)) return 'thành ma'
  if (p.bankrupt) return 'phá sản'
  if (p.bot) return 'bot đánh thay'
  if (!p.connected) return p.absent ? 'vắng' : 'mất kết nối'
  if (p.idle) return 'ngủ quên'
  if (p.signalLost) return p.signalTries > 0 ? `mất sóng ${p.signalTries}/${MAX_SIGNAL_TRIES}` : 'mất sóng'
  return ''
}

export type SaidLines = Record<string, { line: number; at: number }>

/** Câu trêu hiện cạnh người vừa nói, một lúc thì tan. */
function Said({ said }: { said: SaidLines[string] | undefined }) {
  const [gone, setGone] = useState(0)
  const at = said?.at ?? 0
  useEffect(() => {
    if (!at) return
    const timer = setTimeout(() => setGone(at), SAID_MS)
    return () => clearTimeout(timer)
  }, [at])
  const line = said && gone !== at ? SAYS[said.line] : undefined
  return line ? (
    <span className="said" role="status" key={at} data-testid="said">
      {line.text}
    </span>
  ) : null
}

/** Bảng chọn câu để trêu cả bàn (YC-109). */
export function SayPanel({ character, onSay }: { character: string; onSay: (line: number) => void }) {
  return (
    <div className="says">
      {SAYS.map((s, i) => (
        <button key={s.text} onClick={() => onSay(i)} data-testid={`say-${i}`}>
          <Portrait character={character} mood={s.mood} size={36} />
          {s.text}
        </button>
      ))}
    </div>
  )
}

/** Đang giữ Vảy Rồng: lần trả thuê kế tiếp được miễn (CN-39). */
const ScaleMark = () => (
  <svg className="scale" viewBox="0 0 24 26" aria-hidden="true" data-testid="scale">
    <path d="M2 5Q12 0 22 5 21 18 12 25 3 18 2 5Z" />
  </svg>
)

/** Các đối thủ, theo thứ tự lượt; người phá sản xuống cuối (CN-08). */
export function Rivals({ snapshot, me, reaction, reduced, said }: { said: SaidLines; snapshot: GameSnapshot; me: string | null; reaction: Reaction | null; reduced: boolean }) {
  const seats = Object.keys(snapshot.players)
  const ordering = snapshot.phase === 'order'
  const order = ordering ? seats : [...snapshot.order, ...seats.filter((id) => !snapshot.order.includes(id))]
  // Bắt đầu từ người ngay sau mình, như ngồi quanh bàn.
  const at = me ? order.indexOf(me) : -1
  const ids = [...order.slice(at + 1), ...order.slice(0, Math.max(0, at))]
  return (
    <ul className="players" data-testid="players">
      {ids.map((id) => {
        const p = snapshot.players[id]!
        const mood = reaction?.moods[id] ?? restingMood(snapshot, id)
        const text = note(snapshot, id)
        return (
          <li key={id} className={`${id === snapshot.turn && snapshot.phase === 'playing' ? 'turn' : ''}${p.bankrupt ? ' out' : ''}`} data-testid="player" data-seat={id}>
            <Portrait character={p.character} mood={mood} size={34} hop={!reduced && reaction?.lead === id} />
            {/* Đang chọn người đi trước thì tiền ai cũng như nhau: chỗ đó ghi kết quả tung. */}
            <span className={text && !ordering ? 'sr' : 'name'}>{p.name}</span>
            {text && <span className={ordering ? 'cash rolled' : 'name note'}>{text}</span>}
            {ordering ? <span className="sr"><Cash snapshot={snapshot} id={id} /></span> : <Cash snapshot={snapshot} id={id} />}
            {p.cards.length + Number(p.scale) > 0 && <span className="sr">{[...p.cards.map(() => PASS_NAME), ...(p.scale ? ['Vảy Rồng'] : [])].join(', ')}</span>}
            {p.scale && <ScaleMark />}
            <Said said={said[id]} />
          </li>
        )
      })}
    </ul>
  )
}

/** Thẻ tiền của mình; `credits` là số sẽ có khi đang chọn bán để trả nợ. */
export function Mine({ snapshot, me, credits, tossing, reaction, said }: { said: SaidLines; snapshot: GameSnapshot; me: string; credits: number; tossing: boolean; reaction: Reaction | null }) {
  const p = snapshot.players[me]!
  const text = note(snapshot, me)
  return (
    <div className="mine" data-testid="player" data-seat={me}>
      <Portrait character={p.character} mood={reaction?.moods[me] ?? restingMood(snapshot, me)} size={50} />
      <span className="sr">{p.name} (bạn)</span>
      <span className={text ? 'name note' : 'name'}>{text || 'Bạn có'}</span>
      <Cash snapshot={snapshot} id={me} credits={credits} />
      {p.cards.length + Number(p.scale) > 0 && <span className="sr">{[...p.cards.map(() => PASS_NAME), ...(p.scale ? ['Vảy Rồng'] : [])].join(', ')}</span>}
      {p.scale && <ScaleMark />}
      {snapshot.lastRoll.length > 0 && !tossing && (
        <span className="sr" data-testid="last-roll">
          Tung được {snapshot.lastRoll.join(' + ')}
        </span>
      )}
      <Said said={said[me]} />
    </div>
  )
}

/** Bong bóng lời nói của nhân vật mình (YC-53). Đang có thẻ hay bảng thì `quiet`: chỉ còn cho trình đọc màn hình. */
export function Speaker({ snapshot, me, news, toss, quiet, voice }: { snapshot: GameSnapshot; me: string; news: LogLine | null; toss: Toss; quiet: boolean; voice: VoiceMode }) {
  const line = utterance(snapshot, me, news, toss)
  const words = line?.text
  // Màn cai ngục tự nói cả hai vai.
  const arrested = snapshot.turnStep === 'arrest' && snapshot.turn === me
  useEffect(() => {
    if (line) sayOnce(line, !arrested && voiced(voice, snapshot, me, line))
  })
  const about = situation(snapshot, me, news, toss)
  const by = about?.by ?? me
  // Lời đùa không nói rõ luật, nên ghi thẳng thêm một dòng.
  const why = about?.kind === 'spare' && !quiet && (
    <small>
      {about.who === me ? 'Bạn' : playerName(snapshot, about.who ?? '')} ra đôi, khỏi trả thuê {tileName(about.tile ?? -1)}
    </small>
  )
  if (words && by !== me && !quiet) {
    return (
      <div key={words} className="guest">
        <Portrait character={snapshot.players[by]?.character ?? ''} mood="trouble" size={52} />
        <p className="bubble" data-testid="speech">
          <span className="sr">{playerName(snapshot, by)}: </span>
          {words}
          {why}
        </p>
      </div>
    )
  }
  return words ? (
    <p key={words} className={quiet ? 'sr' : 'bubble'} data-testid="speech">
      {words}
      {why}
    </p>
  ) : null
}

/** Báo trước lúc thuê tăng chừng này vòng (CN-24). */
const NOTICE_ROUNDS = 5
const SINK_NOTICE_ROUNDS = 3

/** Vòng đang chơi; sắp tăng hay đang tăng thuê thì ghi thêm. */
export function RoundPill({ round, isle }: { round: number; isle: Isle }) {
  const times = (n: number) => `thuê ×${n.toLocaleString('vi-VN')}`
  // Bậc gần nhất còn ở phía trước.
  const next = [...RENT_STEPS].reverse().find((s) => s.round > round)
  const factor = rentFactor(round)
  const sinking = SINK_ROUND - round
  const text = !isle && sinking > 0 && sinking <= SINK_NOTICE_ROUNDS ? `còn ${sinking} vòng nữa đảo đổi hình` : next && next.round - round <= NOTICE_ROUNDS ? `còn ${next.round - round} vòng nữa ${times(next.factor)}` : factor > 1 ? times(factor) : ''
  return (
    <div className="round" data-testid="round">
      {roundName(round, isle)}
      {text && <span>, {text}</span>}
    </div>
  )
}

const CARD_MOOD: Partial<Record<CardEffect['kind'], Mood>> = { gain: 'collect', collect: 'collect', raise: 'buy', pay: 'pay', share: 'pay', percent: 'pay', repair: 'pay', collapse: 'pay', lost: 'trouble' }

type Told = { title: string; sub: string; who: string; mood: Mood; /** Nhân vật của xóm thay cho chân dung người chơi (CN-38) */ art?: keyof typeof ART }
const ART = { bao, den, lan, loc, rong, trom, vali }

/** Tên các khu ở cạnh có ô `tile`. */
function sideNames(tile: number): string {
  const side = Math.floor(tile / 10)
  return [...new Set(BOARD.flatMap((t) => (t.kind === 'lot' && Math.floor(t.id / 10) === side ? [DISTRICT_NAME[t.district]] : [])))].join(' và ')
}

/** Việc vừa xảy ra, một dòng cho người đang xem. */
function tell(s: GameSnapshot, me: string | null, e: LogLine): Told | null {
  const name = (id: string) => (id === me ? 'Bạn' : playerName(s, id))
  const tile = tileName(e.tile)
  const kind = BOARD[e.tile]?.kind
  const level = levelOf(s.levels, e.tile)
  const owner = s.owners[String(e.tile)] ?? e.from
  const rent = () => `thuê ${rentAt(s, e.tile, owner, level)}`
  switch (e.reason) {
    case 'rent': {
      const built = s.lastRent.tile === e.tile && s.lastRent.level > 0 ? `, ${levelText(s.lastRent.level)}` : ''
      const cut = s.lastRent.tile === e.tile && s.lastRent.payer === e.from ? CUT_TEXT[s.lastRent.cut] : ''
      const sub = isTreat(e.tile) ? `Tiền mừng, ${tile}` : `Thuê ${tile}${built}${cut ? `, ${cut}` : ''}`
      return e.from === me ? { title: `Bạn trả ${name(e.to)}`, sub, who: e.to, mood: 'collect' } : { title: `${name(e.from)} trả ${e.to === me ? 'bạn' : name(e.to)}`, sub, who: e.from, mood: 'pay' }
    }
    case 'buy':
      return { title: `${name(e.from)} đã mua ${tile}`, sub: `${kind !== 'lot' ? 'Khách trả' : level > 0 ? `Có ${levelText(level)}` : 'Đất trống'}${kind === 'lot' ? `, ${rent()}` : ` ${rentAt(s, e.tile, owner, 0)}`}`, who: e.from, mood: 'buy' }
    case 'build': {
      const steps = Math.round(e.amount / buildCostOf(e.tile))
      return { title: level >= HOTEL_LEVEL ? `${name(e.from)} xây khách sạn` : `${name(e.from)} xây thêm ${steps} nhà`, sub: `${tile}, ${rent()}`, who: e.from, mood: 'buy' }
    }
    case 'takeover':
      if (e.to === me) return { title: `${name(e.from)} mua lại ${tile}`, sub: 'Mất ô đất, nhận gấp đôi vốn', who: e.from, mood: 'buy' }
      return { title: e.from === me ? `${tile} là của bạn` : `${name(e.from)} mua lại ${tile}`, sub: `${level > 0 ? `Có ${levelText(level)}` : 'Đất trống'}, ${rent()}`, who: e.from, mood: 'buy' }
    case 'card': {
      const card = CARDS[s.lastCard.card]
      if (!card) return null
      // Người rút vừa đọc câu đùa trên lá rồi, giờ cần biết lá đó làm gì; lá không đổi tiền thì ai cũng cần biết.
      const outcome = cardOutcome(s, me)
      const { target } = s.lastCard
      if (target) return { title: `${name(s.lastCard.player)} chỉ mặt ${target === me ? 'bạn' : name(target)}`, sub: `${card.name}: ${outcome}`, who: s.lastCard.player, mood: 'collect' }
      const sub = s.lastCard.player === me || e.amount === 0 ? outcome.charAt(0).toUpperCase() + outcome.slice(1) : card.text
      return { title: `${name(s.lastCard.player)} rút ${card.name}`, sub, who: s.lastCard.player, mood: CARD_MOOD[card.effect.kind] ?? 'turn' }
    }
    case 'fee':
      return { title: `${name(e.from)} vào ${tile}`, sub: riftOf(e.tile) ? 'Nộp cống một mình cho rồng' : 'Trả tiền cho ngân hàng', who: e.from, mood: 'pay' }
    case 'festival':
      return { title: `Hội chợ ở ${tile}: thuê gấp đôi`, sub: `${name(e.from)} vừa mở hội chợ`, who: e.from, mood: 'win' }
    case 'refuse':
      return { title: `${name(e.from)} cãi cai ngục`, sub: 'Cãi xong vẫn chưa chịu đi', who: e.from, mood: 'pay' }
    case 'transfer':
    case 'triple-double':
    case 'lost-card':
      return { title: `${name(e.from)} ra Đảo Mất Sóng`, sub: { transfer: 'Đi trúng ô Bị Tóm', 'triple-double': 'Ra đôi ba lần liền', 'lost-card': 'Quên đóng cước' }[e.reason], who: e.from, mood: 'trouble' }
    case 'spray':
      return { title: s.isle === 'sky' ? 'Rồng mẹ thưởng cả bàn' : 'Rồng phun nước tặng cả bàn', sub: s.isle === 'sky' && s.round === BLESS_END ? `Mỗi nhà ${cr(e.amount)}. Từ giờ rồng thôi chúc phúc` : `Vòng ${s.round}, mỗi nhà ${cr(e.amount)}`, who: me ?? s.turn, mood: 'collect', art: 'rong' }
    case 'thief': {
      const robbed = []
      for (const x of s.log) if (x.seq > e.seq && x.reason === 'rob') robbed.push(x.from)
      const where = `Trốn ở ${tile}, bao có ${cr(s.thief.bag)}`
      if (robbed.length === 0) return { title: 'Có trộm! Ai tóm được thì lấy cả bao', sub: `${where}. Dừng đúng ô đó là tóm.`, who: me ?? s.turn, mood: 'trouble', art: 'trom' }
      return { title: `Trộm móc túi ${robbed.map((id) => (id === me ? 'bạn' : name(id))).join(', ')}`, sub: where, who: robbed[0]!, mood: 'trouble', art: 'trom' }
    }
    case 'catch':
      return { title: `${name(e.to)} tóm được trộm!`, sub: 'Lấy cả bao, hắn trốn biệt 3 vòng', who: e.to, mood: 'win' }
    case 'drift-in':
      return { title: driftTitle(s.isle, tile), sub: 'Ai đi tới hay đi ngang trước thì được', who: me ?? s.turn, mood: 'turn', art: s.isle === 'tet' ? 'loc' : 'vali' }
    case 'drift': {
      const item = s.lastLuck.kind === 'drift' ? driftItem(s.isle, Number(s.lastLuck.item)) : undefined
      const what = item ? item.name.charAt(0).toLowerCase() + item.name.slice(1) : s.isle === 'tet' ? 'lộc' : 'vali'
      if (e.from) return { title: driftBad(s.isle, name(e.from), what), sub: item?.text ?? '', who: e.from, mood: 'trouble' }
      const sub = s.lastLuck.kind === 'drift' && DRIFTS[Number(s.lastLuck.item)]?.gift === 'brick' ? `${tileName(s.lastLuck.tile)} thêm một cấp, khỏi trả tiền` : (item?.text ?? '')
      return { title: driftGot(s.isle, name(e.to), what), sub, who: e.to, mood: 'win' }
    }
    case 'storm-warn':
      return { title: `Bão sắp vào ${sideNames(e.tile)}`, sub: 'Vòng sau tới, hai nhà cao nhất mất một cấp', who: me ?? s.turn, mood: 'trouble', art: 'bao' }
    case 'storm': {
      const hits = s.log.filter((x) => x.seq >= e.seq && x.reason === 'storm')
      return { title: 'Bão giật bay nhà!', sub: `Mất một cấp: ${hits.map((x) => `${tileName(x.tile)}${x.from ? ` của ${x.from === me ? 'bạn' : name(x.from)}` : ''}`).join(', ')}`, who: hits.find((x) => x.from === me)?.from ?? e.from, mood: 'trouble', art: 'bao' }
    }
    case 'kin': {
      const card = CARDS[s.lastLuck.item]
      return { title: `Bà con thương ${e.to === me ? 'bạn' : name(e.to)} nghèo nhất xóm`, sub: card ? `Dúi cho lá ${card.name}` : 'Dúi cho ít tiền', who: e.to, mood: 'collect' }
    }
    case 'gift':
      return { title: `${name(e.from)} lì xì ${e.to === me ? 'bạn' : name(e.to)}`, sub: GIFT_SAYS[s.lastGift.line] ?? '', who: e.from, mood: 'collect' }
    case 'loan': {
      const l = s.loans.findLast((x) => x.borrower === e.to && x.lender === e.from)
      const sub = l ? `Vòng ${l.due} trả ${cr(l.amount)}${l.tile >= 0 ? `, làm tin ${tileName(l.tile)}` : ''}` : 'Đã vào sổ nợ'
      return e.from ? { title: `${name(e.from)} cho ${e.to === me ? 'bạn' : name(e.to)} vay`, sub, who: e.from, mood: 'collect' } : { title: `${name(e.to)} vay ngân hàng`, sub, who: e.to, mood: 'pay' }
    }
    case 'repay':
      return { title: `${name(e.from)} trả nợ ${e.to === me ? 'bạn' : e.to ? name(e.to) : 'ngân hàng'}`, sub: 'Có vay có trả', who: e.from, mood: 'pay' }
    case 'seize':
      return { title: `${tile} về ${e.to === me ? 'bạn' : e.to ? name(e.to) : 'ngân hàng'}`, sub: `${name(e.from)} không trả được nợ, mất ô làm tin`, who: e.from, mood: 'trouble' }
    case 'extend':
      return { title: `${name(e.to)} cho ${e.from === me ? 'bạn' : name(e.from)} khất nợ`, sub: 'Thêm 2 vòng nữa mới phải trả', who: e.to, mood: 'collect' }
    case 'anger':
      return { title: 'Rồng nổi giận!', sub: 'Vòng sau đảo đổi hình: chìm xuống biển, bay lên trời hay về làng ăn Tết', who: me ?? s.turn, mood: 'trouble', art: 'rong' }
    case 'sink': {
      const hits = s.log.filter((x) => x.seq > e.seq && x.reason === 'quake')
      const lost = hits.map((x) => `${tileName(x.tile)} của ${x.from === me ? 'bạn' : name(x.from)}`).join(', ')
      return { title: 'Đảo vỡ làm bốn, thêm tám ô!', sub: lost ? `Mất một cấp: ${lost}` : 'Chưa ai có nhà nên không mất gì', who: me ?? s.turn, mood: 'trouble', art: 'rong' }
    }
    case 'wave': {
      const others = s.log.filter((x) => x.seq > e.seq && x.reason === 'wave').length
      return { title: `Sóng đẩy ${e.from === me ? 'bạn' : name(e.from)}${others > 0 ? ` và ${others} người nữa` : ''} lùi 3 ô`, sub: `Rồng dậy thì đừng đứng ở khe. Giờ đứng ở ${tile}`, who: e.from, mood: 'trouble' }
    }
    case 'flood':
      return { title: `Nước dâng ngập ô ${floodedTiles(pieceAt(e.tile))}`, sub: 'Ai dừng ở đó khỏi trả thuê, tới lần rồng tới sau', who: me ?? s.turn, mood: 'turn', art: 'rong' }
    case 'ebb':
      return { title: 'Nước rút hẳn', sub: 'Từ giờ ô nào cũng thu thuê như thường', who: me ?? s.turn, mood: 'turn', art: 'rong' }
    case 'lift':
      return { title: 'Cả đảo bay lên trời!', sub: 'Thêm tám ô mây và vòng sen, nhà giữ nguyên, hết bão hết trộm', who: me ?? s.turn, mood: 'win', art: 'rong' }
    case 'tet':
      return { title: dayTitle(s.round), sub: dayNote(s.round), who: me ?? s.turn, mood: 'win', art: s.round === SINK_ROUND || !tetDay(s.round).lions ? 'den' : 'lan' }
    case 'lanterns':
      return { title: `Bắc lồng đèn, mỗi nhà góp ${cr(LANTERN_GIFT)}`, sub: 'Ai không đủ thì có bao nhiêu góp bấy nhiêu', who: e.from, mood: 'pay', art: 'den' }
    case 'new-year':
      return { title: `Giao thừa, mỗi nhà được ${cr(NEW_YEAR_GIFT)}`, sub: 'Chúc mừng năm mới!', who: me ?? s.turn, mood: 'win', art: 'den' }
    case 'lion':
      return { title: `Lân tới ${tile}`, sub: `${name(e.from)} mừng lân lấy may đầu năm`, who: e.from, mood: 'win', art: 'lan' }
    case 'lucky':
      return { title: `${name(e.to)} được lì xì`, sub: 'Mỗi vòng một người bất kì trong làng', who: e.to, mood: 'collect' }
    case 'offering':
      return { title: `${name(e.from)} dâng lễ ở đình`, sub: `Nhận lương ${cr(SALARY)}, dâng lễ ${cr(OFFERING)}`, who: e.from, mood: 'turn' }
    case 'crack':
      return { title: 'Trứng rồng nứt thêm một vết', sub: s.sky.cracks >= EGG_CRACKS ? 'Sắp nở rồi' : `Còn ${EGG_CRACKS - s.sky.cracks} vết nữa thì nở`, who: me ?? s.turn, mood: 'turn', art: 'rong' }
    case 'hatch':
      return { title: 'Trứng rồng nở!', sub: `Rồng nhìn cạnh nào, cạnh đó được chúc phúc: nhà mình thì được ${cr(BLESS_GIFT)}, nhà người khác trả nửa`, who: me ?? s.turn, mood: 'win', art: 'rong' }
    case 'feed':
      return { title: 'Rồng con đòi ăn', sub: `Mỗi người góp ${cr(HATCHLING_FOOD)} tới hết vòng ${GROWN_ROUND - 1}`, who: e.from, mood: 'pay', art: 'rong' }
    case 'perch':
      return { title: `Rồng con đậu lên ${tile}`, sub: `Vòng này ai vào ${owner === me ? 'đất đó của bạn' : 'đó'} cũng khỏi trả thuê`, who: me ?? s.turn, mood: 'turn', art: 'rong' }
    case 'bless':
      return { title: `Rồng chúc phúc cho ${e.to === me ? 'bạn' : name(e.to)}`, sub: `Dừng ở nhà mình trên cạnh rồng nhìn, ${tile}`, who: e.to, mood: 'win' }
    case 'free':
      return { title: `${name(e.from)} khỏi trả thuê ${tile}`, sub: s.isle === 'broken' && isFlooded(e.tile, s.flood) ? 'Ô này đang ngập nước' : s.sky.home === e.tile ? 'Rồng con đang đậu ở đó' : 'Ô này đang bị khóa', who: e.from, mood: 'win' }
    case 'peach':
      return { title: e.tile >= 0 ? `${name(e.to)} ăn Đào Tiên` : `${name(e.to)} ăn Đào Tiên cho vui`, sub: e.tile >= 0 ? `${tile} thêm một cấp, khỏi trả tiền` : 'Chưa có ô đất nào để xây', who: e.to, mood: 'buy' }
    case 'lock':
      return { title: `${name(e.from)} khóa ${tile}`, sub: `Ô của ${e.to === me ? 'bạn' : name(e.to)}, không thu thuê tới hết vòng ${s.sky.locks[String(e.tile)] ?? s.round}`, who: e.from, mood: 'trouble' }
    case 'bell': {
      const paid = s.log.filter((x) => x.seq > e.seq && x.reason === 'rent' && x.to === e.to)
      const from = paid.map((x) => (x.from === me ? 'bạn' : name(x.from))).join(', ')
      return { title: `${name(e.to)} rung Chuông Trời`, sub: paid.length > 0 ? `Thu ${cr(paid.reduce((sum, x) => sum + x.amount, 0))} của ${from}` : 'Không ai đang đứng trên đất đó', who: e.to, mood: 'collect' }
    }
    case 'wind':
      return { title: 'Gió Lành đưa cả bàn tới 3 ô', sub: 'Tới nơi thì đứng yên, không ai trả thuê', who: e.from, mood: 'turn' }
    case 'rainbow':
      return { title: `${name(e.to)} được Cầu Vồng`, sub: 'Lượt sau tự chọn đi mấy ô', who: e.to, mood: 'win' }
    case 'thunder':
      return { title: e.tile >= 0 ? `Sét Trời đánh ${tile}` : 'Sét Trời đánh hụt', sub: e.tile >= 0 ? `Nhà cao nhất bàn${e.from ? `, của ${e.from === me ? 'bạn' : name(e.from)}` : ''}, mất một cấp` : 'Chưa ai xây nhà', who: e.from || (me ?? s.turn), mood: 'trouble', art: 'bao' }
    case 'mirror':
      return { title: `${name(e.from)} soi Gương Thần`, sub: `Tới ${tile}, chỗ người trước vừa dừng`, who: e.from, mood: 'turn' }
    case 'pardon':
      return { title: `${name(e.to)} ngồi Tòa Sen`, sub: 'Lần rồng đòi cống kế tiếp khỏi góp', who: e.to, mood: 'win' }
    case 'pardoned':
      return { title: `Tòa Sen đỡ cho ${e.from === me ? 'bạn' : name(e.from)}`, sub: 'Lần này khỏi góp cống', who: e.from, mood: 'win' }
    case 'star':
      return { title: `${name(e.to)} được thẻ Nửa Thuê`, sub: 'Lần trả thuê kế tiếp còn một nửa', who: e.to, mood: 'win' }
    case 'comet':
      return { title: `${name(e.from)} kéo ${e.to === me ? 'bạn' : name(e.to)} về ${tile}`, sub: 'Sao Băng: tới nơi thì đưa tiền mừng', who: e.from, mood: 'collect' }
    case 'eclipse':
      return { title: 'Nguyệt Thực!', sub: `${name(e.to)} vừa gọi, hết vòng này ai cũng trả nửa tiền thuê`, who: e.to, mood: 'win' }
    case 'climb':
      return { title: `${name(e.from)} lên vòng sen`, sub: 'Đi quanh ổ rồng, không ai thu thuê', who: e.from, mood: 'turn' }
    case 'descend':
      return { title: `${name(e.from)} xuống lại bến`, sub: tile, who: e.from, mood: 'turn' }
    case 'scale':
      return { title: `${name(e.from)} nhặt được Vảy Rồng`, sub: 'Lần trả thuê kế tiếp được miễn', who: e.from, mood: 'win' }
    case 'shield':
      return { title: `Vảy Rồng đỡ cho ${e.from === me ? 'bạn' : name(e.from)}`, sub: `Khỏi trả thuê ${tile}, vảy vỡ rồi`, who: e.from, mood: 'win' }
    case 'whirl':
      return { title: `${name(e.from)} bị xoáy nước cuốn đi`, sub: `Dạt vào ${tile}`, who: e.from, mood: 'trouble' }
    case 'treasure':
      return { title: `${name(e.to)} mở được Kho Báu`, sub: 'Rương chìm dưới khe', who: e.to, mood: 'win' }
    case 'blow':
      return { title: `${name(e.from)} thổi ${e.to === me ? 'bạn' : name(e.to)} lùi 3 ô`, sub: `Giờ đứng ở ${tile}, không ai trả thuê`, who: e.to, mood: 'trouble' }
    case 'swap':
      return { title: `${name(e.from)} đổi chỗ với ${e.to === me ? 'bạn' : name(e.to)}`, sub: 'Đứng yên ở chỗ mới, không ai trả thuê', who: e.from, mood: 'turn' }
    case 'pearl':
      return { title: `${name(e.from)} được Ngọc Rồng`, sub: 'Tung thêm một lượt nữa', who: e.from, mood: 'win' }
    case 'ride':
      return { title: `${name(e.from)} cưỡi rồng`, sub: `Bay tới ${tile}`, who: e.from, mood: 'win' }
    case 'scare': {
      const ghost = s.lastScare.victim === e.from && s.lastScare.tile === e.tile ? s.lastScare.ghost : ''
      const by = ghost === me ? 'Bạn' : `Ma ${ghost ? playerName(s, ghost) : 'cháy túi'}`
      return { title: `${by} hù ${e.from === me ? 'bạn' : name(e.from)} ở ${tile}`, sub: e.to ? `Rơi tiền cho ${e.to === me ? 'bạn' : name(e.to)}, người nghèo nhất` : 'Nghèo quá, chỉ giật mình thôi', who: ghost || e.from, mood: 'win' }
    }
    case 'owe':
      return { title: `${name(e.to)} cho ${e.from === me ? 'bạn' : name(e.from)} ghi nợ`, sub: 'Tiền thuê vào sổ, không tính lãi', who: e.to, mood: 'collect' }
    case 'mercy':
      return { title: `${name(e.to)} bớt nửa tiền thuê`, sub: `Thương tình ${e.from === me ? 'bạn' : name(e.from)} cháy túi`, who: e.to, mood: 'collect' }
    case 'bankrupt':
    case 'surrender':
    case 'removed': {
      const what = { bankrupt: 'cháy túi rồi', surrender: 'bỏ cuộc', removed: 'rời ván' }[e.reason]
      return { title: `${name(e.from)} ${what}`, sub: `Tài sản về ${e.to === me ? 'bạn' : e.to ? name(e.to) : 'ngân hàng'}`, who: e.from, mood: 'trouble' }
    }
    case 'trade': {
      const { result, kind: about } = s.lastTrade
      const to = e.to === me ? 'bạn' : name(e.to)
      const from = e.from === me ? 'bạn' : name(e.from)
      if (about && result === 'declined') return { title: `${name(e.to)} lắc đầu với ${from}`, sub: { loan: 'Chuyện vay không thành', extend: 'Không cho khất, tới hạn là phải trả', rent: 'Đòi đủ tiền thuê' }[about], who: e.to, mood: 'pay' }
      if (result === 'accepted') return { title: `${name(e.from)} và ${to} đã đổi xong`, sub: e.note ?? '', who: e.to, mood: 'collect' }
      if (result === 'declined') return { title: `${name(e.to)} từ chối đổi với ${from}`, sub: 'Thử ra giá khác xem', who: e.to, mood: 'pay' }
      if (result === 'expired') return { title: `${name(e.to)} không trả lời`, sub: `Đề nghị của ${from} hết giờ`, who: e.to, mood: 'idle' }
      if (result === 'cancelled') return e.from === me ? null : { title: `${name(e.from)} rút lại đề nghị`, sub: 'Chưa đổi gì cả', who: e.from, mood: 'idle' }
      return { title: 'Đề nghị không còn hợp lệ', sub: 'Chưa đổi gì cả', who: e.from, mood: 'idle' }
    }
    default:
      return null
  }
}

/** Đồng hồ của việc cả bàn đang chờ, chỉ hiện khi sắp hết giờ (CN-28). */
export function Clock({ seconds, who }: { seconds: number; who: string }) {
  return (
    <div className={seconds <= 10 ? 'clock hurry' : 'clock'} role="timer" data-testid="turn-clock">
      {who} còn <b>{seconds}</b> giây
    </div>
  )
}

/** Có gì để báo về việc này không. */
export const canTell = (s: GameSnapshot, me: string | null, e: LogLine) => tell(s, me, e) !== null

/** Thẻ báo việc vừa xảy ra: ai, ở đâu, mình được hay mất bao nhiêu. */
export function ToldCard({ snapshot, me, news }: { snapshot: GameSnapshot; me: string | null; news: LogLine }) {
  const told = tell(snapshot, me, news)
  if (!told) return null
  const { text, tone } = signed(news, me)
  // Lá của người khác: tiền của họ, ghi dấu cho biết được hay mất.
  const sign = news.reason === 'card' && text && !tone ? (news.from ? '−' : '+') : ''
  return (
    <div className="told" role="status" data-testid={news.reason === 'rent' ? 'rent-card' : 'told'}>
      {told.art ? <img className="art" src={ART[told.art]} width={44} height={44} alt="" draggable={false} /> : <Portrait character={snapshot.players[told.who]?.character ?? ''} mood={told.mood} size={44} />}
      <p>
        <b data-testid={news.reason === 'festival' ? 'festival-now' : undefined}>{told.title}</b>
        <span>{told.sub}</span>
      </p>
      {text && (
        <strong className={tone}>
          {sign}
          {text}
        </strong>
      )}
    </div>
  )
}

/** Tiền thuê bay từ người trả sang người nhận (YC-29); chỗ đang ẩn thì thôi. */
export function FlyingMoney({ reaction, area }: { reaction: Reaction; area: RefObject<HTMLElement | null> }) {
  const notes = useRef<(HTMLSpanElement | null)[]>([])
  useLayoutEffect(() => {
    const root = area.current
    if (!root) return
    const box = root.getBoundingClientRect()
    // Khung HUD có thể đang phóng theo cỡ màn hình: đổi điểm ảnh thật về đơn vị trong khung.
    const k = box.width / root.offsetWidth || 1
    const spot = (id: string) => {
      const r = root.querySelector(`[data-seat="${CSS.escape(id)}"] .portrait`)?.getBoundingClientRect()
      return r?.width ? `translate(${(r.left - box.left + r.width / 2) / k - 30}px, ${(r.top - box.top + r.height / 2) / k - 12}px)` : null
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
  }, [reaction, area])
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

