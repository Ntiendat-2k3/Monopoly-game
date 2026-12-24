import { useLayoutEffect, useRef, type RefObject } from 'react'
import { BOARD, CARDS, HOTEL_LEVEL, MAX_SIGNAL_TRIES, RENT_STEPS, buildCostOf, levelOf, rentFactor, type CardEffect } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { rentAt } from './Decide'
import { signed, type LogLine } from './LogPanel'
import { restingMood, type Mood, type Reaction } from './moods'
import { Portrait } from './Portrait'
import { PASS_NAME, levelText, orderNote, ownedBy, playerName, tileName } from './text'
import { situation, speech, type Toss } from './voice'

const ICONS = {
  trade: 'M4 8h13l-4-4M20 16H7l4 4',
  view: 'M12 4 21 9l-9 5-9-5zM3 14l9 5 9-5',
  zoomIn: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5M8 11h6M11 8v6',
  menu: 'M5 7h14M5 12h14M5 17h14',
  close: 'M6 6l12 12M18 6 6 18',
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
  if (p.bankrupt) return 'phá sản'
  if (p.bot) return 'bot đánh thay'
  if (!p.connected) return p.absent ? 'vắng' : 'mất kết nối'
  if (p.signalLost) return p.signalTries > 0 ? `mất sóng ${p.signalTries}/${MAX_SIGNAL_TRIES}` : 'mất sóng'
  return ''
}

/** Các đối thủ, theo thứ tự lượt; người phá sản xuống cuối (CN-08). */
export function Rivals({ snapshot, me, reaction, reduced }: { snapshot: GameSnapshot; me: string | null; reaction: Reaction | null; reduced: boolean }) {
  const seats = Object.keys(snapshot.players)
  const order = snapshot.phase === 'order' ? seats : [...snapshot.order, ...seats.filter((id) => !snapshot.order.includes(id))]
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
            <Portrait character={p.character} mood={mood} size={38} hop={!reduced && reaction?.lead === id} />
            <span className={text ? 'sr' : 'name'}>{p.name}</span>
            {text && <span className="name note">{text}</span>}
            <Cash snapshot={snapshot} id={id} />
            {p.cards.length > 0 && <span className="sr">{p.cards.map(() => PASS_NAME).join(', ')}</span>}
          </li>
        )
      })}
    </ul>
  )
}

/** Thẻ tiền của mình; `credits` là số sẽ có khi đang chọn bán để trả nợ. */
export function Mine({ snapshot, me, credits, tossing, reaction }: { snapshot: GameSnapshot; me: string; credits: number; tossing: boolean; reaction: Reaction | null }) {
  const p = snapshot.players[me]!
  const text = note(snapshot, me)
  return (
    <div className="mine" data-testid="player" data-seat={me}>
      <Portrait character={p.character} mood={reaction?.moods[me] ?? restingMood(snapshot, me)} size={50} />
      <span className="sr">{p.name} (bạn)</span>
      <span className={text ? 'name note' : 'name'}>{text || 'Bạn có'}</span>
      <Cash snapshot={snapshot} id={me} credits={credits} />
      {p.cards.length > 0 && <span className="sr">{p.cards.map(() => PASS_NAME).join(', ')}</span>}
      {snapshot.lastRoll.length > 0 && !tossing && (
        <span className="sr" data-testid="last-roll">
          Tung được {snapshot.lastRoll.join(' + ')}
        </span>
      )}
    </div>
  )
}

/** Bong bóng lời nói của nhân vật mình (YC-53). Đang có thẻ hay bảng thì `quiet`: chỉ còn cho trình đọc màn hình. */
export function Speaker({ snapshot, me, news, toss, quiet }: { snapshot: GameSnapshot; me: string; news: LogLine | null; toss: Toss; quiet: boolean }) {
  const words = speech(snapshot, me, news, toss)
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

/** Vòng đang chơi; sắp tăng hay đang tăng thuê thì ghi thêm. */
export function RoundPill({ round }: { round: number }) {
  const times = (n: number) => `thuê ×${n.toLocaleString('vi-VN')}`
  // Bậc gần nhất còn ở phía trước.
  const next = [...RENT_STEPS].reverse().find((s) => s.round > round)
  const factor = rentFactor(round)
  const text = next && next.round - round <= NOTICE_ROUNDS ? `còn ${next.round - round} vòng nữa ${times(next.factor)}` : factor > 1 ? times(factor) : ''
  return (
    <div className="round" data-testid="round">
      Vòng {round}
      {text && <span>, {text}</span>}
    </div>
  )
}

const CARD_MOOD: Partial<Record<CardEffect['kind'], Mood>> = { gain: 'collect', collect: 'collect', raise: 'buy', pay: 'pay', share: 'pay', percent: 'pay', repair: 'pay', collapse: 'pay', lost: 'trouble' }

type Told = { title: string; sub: string; who: string; mood: Mood }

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
      const sub = `Thuê ${tile}${built}`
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
      return card ? { title: `${name(s.lastCard.player)} rút ${card.name}`, sub: card.text, who: s.lastCard.player, mood: CARD_MOOD[card.effect.kind] ?? 'turn' } : null
    }
    case 'fee':
      return { title: `${name(e.from)} vào ${tile}`, sub: 'Trả tiền cho ngân hàng', who: e.from, mood: 'pay' }
    case 'festival':
      return { title: `Hội chợ ở ${tile}: thuê gấp đôi`, sub: `${name(e.from)} vừa mở hội chợ`, who: e.from, mood: 'win' }
    case 'refuse':
      return { title: `${name(e.from)} cãi cai ngục`, sub: 'Cãi xong vẫn chưa chịu đi', who: e.from, mood: 'pay' }
    case 'transfer':
    case 'triple-double':
    case 'lost-card':
      return { title: `${name(e.from)} ra Đảo Mất Sóng`, sub: { transfer: 'Đi trúng ô Bị Tóm', 'triple-double': 'Ra đôi ba lần liền', 'lost-card': 'Quên đóng cước' }[e.reason], who: e.from, mood: 'trouble' }
    default:
      return null
  }
}

/** Có gì để báo về việc này không. */
export const canTell = (s: GameSnapshot, me: string | null, e: LogLine) => tell(s, me, e) !== null

/** Thẻ báo việc vừa xảy ra: ai, ở đâu, mình được hay mất bao nhiêu. */
export function ToldCard({ snapshot, me, news }: { snapshot: GameSnapshot; me: string | null; news: LogLine }) {
  const told = tell(snapshot, me, news)
  if (!told) return null
  const { text, tone } = signed(news, me)
  return (
    <div className="told" role="status" data-testid={news.reason === 'rent' ? 'rent-card' : 'told'}>
      <Portrait character={snapshot.players[told.who]?.character ?? ''} mood={told.mood} size={44} />
      <p>
        <b data-testid={news.reason === 'festival' ? 'festival-now' : undefined}>{told.title}</b>
        <span>{told.sub}</span>
      </p>
      {text && <strong className={tone}>{text}</strong>}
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

