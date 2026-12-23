import { useLayoutEffect, useRef, type RefObject } from 'react'
import { BOARD, CARD_NAMES, FERRY_RENT, HOTEL_LEVEL, LATE_ROUND, MAX_SIGNAL_TRIES, lotsIn, rentFactor } from '@benden/rules'
import type { GameSnapshot, LogEntry } from '@benden/protocol'
import { DISTRICT_COLOR, DISTRICT_DEEP, DISTRICT_NAME } from './board/layout'
import { restingMood, type Reaction } from './moods'
import { Figure, Portrait } from './Portrait'
import { levelText, orderNote, ownedBy, playerName, tileName } from './text'
import { rentHeadline, speech } from './voice'

const ICONS = {
  trade: 'M4 8h13l-4-4M20 16H7l4 4',
  build: 'M4 11 12 4l8 7v9H4zM10 20v-5h4v5',
  log: 'M6 4h12v16H6zM9 9h6M9 13h6M9 17h3',
  view: 'M12 4 21 9l-9 5-9-5zM3 14l9 5 9-5',
  zoomIn: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5M8 11h6M11 8v6',
  menu: 'M5 7h14M5 12h14M5 17h14',
  sound: 'M4 10v4h4l5 4V6L8 10zM16 9q3 3 0 6M19 7q5 5 0 10',
  mute: 'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4',
  close: 'M6 6l12 12M18 6 6 18',
}

export function Icon({ name, size = 24 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  )
}

const FERRY_COLOR = '#8792B8'

/** Thẻ màu của từng ô đang giữ; tên ô nằm trong chữ ẩn cho trình đọc màn hình. */
function Deeds({ snapshot, id }: { snapshot: GameSnapshot; id: string }) {
  const tiles = Object.keys(snapshot.owners).filter((t) => snapshot.owners[t] === id).map(Number).sort((x, y) => x - y)
  return (
    <span className="deeds" data-testid="owned">
      <span className="sr">{ownedBy(snapshot, id).join(', ')}</span>
      {tiles.map((t) => {
        const tile = BOARD[t]!
        return <i key={t} title={tile.name} className={snapshot.mortgaged[String(t)] ? 'pawned' : undefined} style={{ background: tile.kind === 'lot' ? DISTRICT_COLOR[tile.district] : FERRY_COLOR }} />
      })}
    </span>
  )
}

function Cash({ snapshot, id }: { snapshot: GameSnapshot; id: string }) {
  const p = snapshot.players[id]!
  return (
    <span className="cash" data-testid="position">
      <span className="sr">ô {String(p.position).padStart(2, '0')} · </span>
      {p.credits}
      <span className="unit"> CR</span>
    </span>
  )
}

/** Tình trạng ngắn cạnh tên; rỗng là bình thường. */
function note(snapshot: GameSnapshot, id: string) {
  const p = snapshot.players[id]!
  if (snapshot.phase === 'order') return orderNote(p).replace(/^ · /, '')
  if (p.bankrupt) return 'phá sản'
  if (p.bot) return 'bot đánh thay'
  if (!p.connected) return p.absent ? 'vắng' : 'mất kết nối'
  if (p.signalLost) return p.signalTries > 0 ? `mất tín hiệu ${p.signalTries}/${MAX_SIGNAL_TRIES}` : 'mất tín hiệu'
  if (p.cards.length > 0) return p.cards.length > 1 ? `${p.cards.length} ${CARD_NAMES.pass}` : CARD_NAMES.pass
  return snapshot.turn === id ? 'đang đi' : ''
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
          <li key={id} className={`${id === snapshot.turn ? 'turn' : ''}${p.bankrupt ? ' out' : ''}${mood === 'pay' ? ' hurt' : ''}`} data-testid="player" data-seat={id}>
            <Portrait character={p.character} mood={mood} size={68} hop={!reduced && reaction?.lead === id} />
            <span className="name">{p.name}</span>
            {text && <span className="note">{text}</span>}
            <Cash snapshot={snapshot} id={id} />
            <Deeds snapshot={snapshot} id={id} />
          </li>
        )
      })}
    </ul>
  )
}

/** Thẻ của mình: tên, tiền, đất, lần tung gần nhất. Màn dọc chỉ còn chân dung, tiền và tình trạng (DY-13). */
export function Mine({ snapshot, me, tossing, reaction, portrait }: { snapshot: GameSnapshot; me: string; tossing: boolean; reaction: Reaction | null; portrait: boolean }) {
  const p = snapshot.players[me]!
  const text = p.signalLost || p.cards.length > 0 || p.bankrupt || snapshot.phase === 'order' ? note(snapshot, me) : ''
  if (portrait)
    return (
      <div className="mine" data-testid="player" data-seat={me}>
        <Portrait character={p.character} mood={reaction?.moods[me] ?? restingMood(snapshot, me)} size={50} />
        <span className="sr">{p.name} (bạn)</span>
        <span className={text ? 'name note' : 'name'}>{text || 'Bạn có'}</span>
        <Cash snapshot={snapshot} id={me} />
        <Deeds snapshot={snapshot} id={me} />
        {snapshot.lastRoll.length > 0 && !tossing && (
          <span className="sr" data-testid="last-roll">
            Tung được {snapshot.lastRoll.join(' + ')}
          </span>
        )}
      </div>
    )
  return (
    <div className="mine" data-testid="player">
      <span className="name">{p.name} (bạn)</span>
      <Cash snapshot={snapshot} id={me} />
      <span className="side">
        {snapshot.lastRoll.length > 0 && !tossing && <span data-testid="last-roll">Tung được {snapshot.lastRoll.join(' + ')}</span>}
        {text && <span className="note">{text}</span>}
        <Deeds snapshot={snapshot} id={me} />
      </span>
    </div>
  )
}

/** Nhân vật của mình và bong bóng lời nói (YC-53). Màn dọc chỉ có bong bóng, tự tắt sau vài giây (DY-13). */
export function Speaker({ snapshot, me, reaction, news, portrait }: { snapshot: GameSnapshot; me: string; reaction: Reaction | null; news: LogEntry | null; portrait: boolean }) {
  const p = snapshot.players[me]
  if (!p) return null
  const words = speech(snapshot, me, news)
  const lucky = news?.to === me && news.reason === 'rent'
  return (
    <div className="speaker" data-seat={portrait ? undefined : me}>
      {!portrait && <Figure character={p.character} mood={reaction?.moods[me] ?? (lucky ? 'collect' : restingMood(snapshot, me))} />}
      {words && (
        <p key={words} className="bubble" data-testid="speech">
          {words}
        </p>
      )}
    </div>
  )
}

/** Vòng đang chơi, báo trước lúc thuê gấp đôi; `soon` là còn không quá 5 vòng hay đã tới (CN-24). */
export function RoundPill({ round }: { round: number }) {
  const left = LATE_ROUND - round
  const soon = left <= 5
  const text = left <= 0 ? 'tiền thuê đang gấp đôi' : soon ? `còn ${left} vòng nữa tiền thuê gấp đôi` : `từ vòng ${LATE_ROUND} tiền thuê gấp đôi`
  return (
    <div className={soon ? 'round soon' : 'round'} data-testid="round">
      <strong>Vòng {round}</strong>
      <span className="sr"> · </span>
      <span className="bar" aria-hidden="true">
        <i style={{ width: `${Math.min(100, (round / LATE_ROUND) * 100)}%` }} />
      </span>
      <span className="when">{text}</span>
    </div>
  )
}

/** Thẻ lô đang chào mua: khu, tên, các mức thuê, ai đang giữ phần còn lại của khu. Màn dọc thu còn một hàng, chạm thì mở đủ (DY-13). */
export function OfferCard({ snapshot, tile, me, portrait }: { snapshot: GameSnapshot; tile: number; me: string | null; portrait: boolean }) {
  const lot = BOARD[tile]
  if (!lot || (lot.kind !== 'lot' && lot.kind !== 'ferry')) return null
  const k = rentFactor(snapshot.round)
  const rows: [string, number][] =
    lot.kind === 'lot'
      ? [
          ['Đất trống', lot.rent * k],
          ['1 nhà', lot.houseRent[0]! * k],
          ['4 nhà', lot.houseRent[3]! * k],
          ['Khách sạn', lot.houseRent[HOTEL_LEVEL - 1]! * k],
        ]
      : [
          ['Có 1 phà', FERRY_RENT[1] * k],
          ['Có 2 phà', FERRY_RENT[2] * k],
        ]
  const rest = lot.kind === 'lot' ? lotsIn(lot.district).filter((t) => t.id !== tile) : []
  const holders = [...new Set(rest.map((t) => snapshot.owners[String(t.id)] ?? ''))]
  const holder = holders.length === 1 ? holders[0] : ''
  const background = lot.kind === 'lot' ? DISTRICT_DEEP[lot.district] : '#4A5688'
  const title = (
    <>
      <span>{lot.kind === 'lot' ? DISTRICT_NAME[lot.district] : 'Bến phà'}</span>
      <h2>{lot.name}</h2>
    </>
  )
  const details = (
    <>
      <dl>
        {rows.map(([label, rent]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{rent} CR</dd>
          </div>
        ))}
      </dl>
      {holder && (
        <p className="holder">
          <Portrait character={snapshot.players[holder]?.character ?? ''} mood="turn" size={40} />
          <span>{holder === me ? 'Mua là đủ khu, xây nhà được luôn' : `${playerName(snapshot, holder)} đang giữ hai lô còn lại của khu này`}</span>
        </p>
      )}
    </>
  )
  if (portrait)
    return (
      <details className="offer" data-testid="offer" style={{ background }}>
        <summary>
          <div>{title}</div>
          <span className="range">
            Thuê {rows[0]![1]} đến {rows[rows.length - 1]![1]} CR
          </span>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 15l7-7 7 7" />
          </svg>
        </summary>
        {details}
      </details>
    )
  return (
    <div className="offer" data-testid="offer">
      <header style={{ background }}>{title}</header>
      {details}
    </div>
  )
}

/** Thẻ vừa thu thuê: ai trả ai bao nhiêu, vì lô nào (AC-06). */
export function RentCard({ snapshot, entry, me, portrait }: { snapshot: GameSnapshot; entry: LogEntry; me: string | null; portrait: boolean }) {
  const level = snapshot.lastRent.tile === entry.tile ? snapshot.lastRent.level : 0
  if (portrait) {
    const payer = entry.from === me ? 'Bạn' : playerName(snapshot, entry.from)
    const owner = entry.to === me ? 'bạn' : playerName(snapshot, entry.to)
    return (
      <div className="rent" data-testid="rent-card">
        <Portrait character={snapshot.players[entry.from]?.character ?? ''} mood="pay" size={42} />
        <p>
          <b>
            {payer} trả {owner}
          </b>
          <span>
            Thuê {tileName(entry.tile)}
            {level > 0 ? `, ${levelText(level)}` : ''}
          </span>
        </p>
        <strong className={entry.to === me ? 'in' : entry.from === me ? 'out' : undefined}>
          {entry.to === me ? '+' : entry.from === me ? '−' : ''}
          {entry.amount} CR
        </strong>
      </div>
    )
  }
  return (
    <div className="rent" data-testid="rent-card">
      <h2>{rentHeadline(snapshot, entry)}</h2>
      <Portrait character={snapshot.players[entry.from]?.character ?? ''} mood="pay" size={72} />
      <div>
        <strong>{entry.amount} CR</strong>
        <svg aria-hidden="true" width="100" height="18" viewBox="0 0 100 18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9h92M87 2l8 7-8 7" />
        </svg>
        <span>
          Thuê {tileName(entry.tile)}
          {level > 0 ? `, ${levelText(level)}` : ''}
        </span>
      </div>
      <Portrait character={snapshot.players[entry.to]?.character ?? ''} mood="collect" size={72} />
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
      const r = root.querySelector(`[data-seat="${CSS.escape(id)}"] :is(.portrait, .figure)`)?.getBoundingClientRect()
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

