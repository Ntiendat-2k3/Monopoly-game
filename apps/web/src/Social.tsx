import { useState } from 'react'
import { CARDS, GIFT_AMOUNTS } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { Portrait } from './Portrait'
import { GIFT_SAYS } from './says'
import { cr, playerName } from './text'

// Chơi với nhau (CN-36): lá chỉ mặt và lì xì.

/** Rút trúng lá chỉ mặt: chọn một người trong bàn. */
export function PointPanel({ snapshot, me, busy, onPoint }: { snapshot: GameSnapshot; me: string; busy: boolean; onPoint: (to: string) => void }) {
  const card = CARDS[snapshot.lastCard.card]
  if (card?.effect.kind !== 'pick') return null
  const { act, amount } = card.effect
  const ask = {
    take: `Người bạn chọn phải đưa bạn ${cr(amount)}.`,
    fine: `Người bạn chọn phải nộp phạt ${cr(amount)}.`,
    give: `Bạn phải đưa người được chọn ${cr(amount)}.`,
    split: `Hoá đơn ${cr(amount)}, bạn và người được chọn mỗi người một nửa.`,
  }[act]
  return (
    <section className="card sheet" aria-label={card.name} data-testid="point-panel">
      <h2>{card.name}: chỉ mặt ai?</h2>
      <p className="intro">{ask}</p>
      <div className="faces">
        {snapshot.order
          .filter((id) => id !== me)
          .map((id) => (
            <button key={id} disabled={busy} onClick={() => onPoint(id)} data-testid={`point-${playerName(snapshot, id)}`}>
              <Portrait character={snapshot.players[id]!.character} mood="trouble" size={56} />
              <strong>{playerName(snapshot, id)}</strong>
              <small>{cr(snapshot.players[id]!.credits)}</small>
            </button>
          ))}
      </div>
    </section>
  )
}

/** Lì xì: chọn người, chọn mức, chọn câu gửi kèm. */
export function GiftPanel({ snapshot, me, online, onGive }: { snapshot: GameSnapshot; me: string; online: boolean; onGive: (to: string, amount: number, line: number) => void }) {
  const friends = snapshot.order.filter((id) => id !== me)
  const [picked, setPicked] = useState('')
  const [amount, setAmount] = useState<number>(50)
  const [line, setLine] = useState(0)
  // Người vừa chọn có thể ra khỏi ván trong lúc bảng đang mở.
  const to = friends.includes(picked) ? picked : (friends[0] ?? '')
  const credits = snapshot.players[me]?.credits ?? 0
  return (
    <div className="loan-form" data-testid="gift-form">
      <div className="choices" role="radiogroup" aria-label="Lì xì ai">
        {friends.map((id) => (
          <button key={id} role="radio" aria-checked={to === id} onClick={() => setPicked(id)} data-testid={`gift-${playerName(snapshot, id)}`}>
            <Portrait character={snapshot.players[id]!.character} mood="idle" size={28} />
            {playerName(snapshot, id)}
          </button>
        ))}
      </div>
      <div className="pick-row" role="radiogroup" aria-label="Bao nhiêu">
        {GIFT_AMOUNTS.map((n) => (
          <button key={n} role="radio" aria-checked={amount === n} disabled={n > credits} onClick={() => setAmount(n)} data-testid={`gift-amount-${n}`}>
            {cr(n)}
          </button>
        ))}
      </div>
      <div className="gift-says" role="radiogroup" aria-label="Câu gửi kèm">
        {GIFT_SAYS.map((text, i) => (
          <button key={text} role="radio" aria-checked={line === i} onClick={() => setLine(i)} data-testid={`gift-line-${i}`}>
            {text}
          </button>
        ))}
      </div>
      <button className="primary" disabled={!online || !to || amount > credits} onClick={() => onGive(to, amount, line)} data-testid="send-gift">
        {amount > credits ? `Bạn chỉ có ${cr(credits)}` : `Lì xì ${playerName(snapshot, to)} ${cr(amount)}`}
      </button>
    </div>
  )
}
