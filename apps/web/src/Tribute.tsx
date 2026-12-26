import { tributeChoices, tributeShare } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import rong from './assets/nhan-vat/rong.svg?url'
import { Portrait } from './Portrait'
import { cr, playerName } from './text'

// Rồng đòi cống (CN-38): cả bàn cùng chọn trong bụng, rồi lật một lượt.

/** Theo thứ tự của `tributeChoices`. */
const SAYS = ['Ăn ké', 'Góp đủ phần', 'Gánh cả xóm']

export const tributeNeed = (s: GameSnapshot) => s.tribute.seats.length * tributeShare(s.round)

/** Đang góp: người phải góp thấy ba nút, ai cũng thấy đã có mấy nhà chọn xong. */
export function TributePanel({ snapshot, me, busy, onOffer }: { snapshot: GameSnapshot; me: string | null; busy: boolean; onOffer: (amount: number) => void }) {
  const { seats, chosen } = snapshot.tribute
  const need = tributeNeed(snapshot)
  const mine = !!me && seats.includes(me)
  const choosing = mine && !chosen.includes(me)
  const credits = me ? (snapshot.players[me]?.credits ?? 0) : 0
  const out = !me || !!snapshot.players[me]?.bankrupt
  return (
    <section className="card sheet tribute" aria-label="Rồng đòi cống" data-testid="tribute-panel">
      <header>
        <img src={rong} alt="" width={64} height={64} draggable={false} />
        <div>
          <h2>Rồng đòi {cr(need)}</h2>
          <p>{choosing ? `Góp thiếu thì người góp ít nhất phải trả đủ ${cr(need)}, tiền đã góp không trả lại.` : mine ? 'Bạn góp rồi. Chờ mọi người nữa thôi.' : out ? 'Cả xóm đang góp cống.' : 'Túi bạn mỏng quá, rồng tha cho.'}</p>
        </div>
      </header>
      {choosing && (
        <div className="offers" role="group" aria-label="Bạn góp bao nhiêu">
          {tributeChoices(snapshot.round).map((n, i) => (
            <button key={n} disabled={busy || n > credits} onClick={() => onOffer(n)} data-testid={`offer-${n}`}>
              <strong>{n === 0 ? '0 CR' : cr(n)}</strong>
              <small>{n > credits ? 'Không đủ tiền' : SAYS[i]}</small>
            </button>
          ))}
        </div>
      )}
      <ul className="payers">
        {seats.map((id) => (
          <li key={id} className={chosen.includes(id) ? 'done' : ''} data-testid={`payer-${playerName(snapshot, id)}`}>
            <Portrait character={snapshot.players[id]!.character} mood={chosen.includes(id) ? 'idle' : 'turn'} size={34} />
            <span>
              {id === me ? 'Bạn' : playerName(snapshot, id)}
              <small>{chosen.includes(id) ? 'Đã góp' : 'Đang tính'}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Lật: ai góp bao nhiêu, đủ hay thiếu, ai bị quắp. */
export function TributeReveal({ snapshot, me }: { snapshot: GameSnapshot; me: string | null }) {
  const { seats, gave, need, total, victim } = snapshot.lastTribute
  const name = (id: string) => (id === me ? 'bạn' : playerName(snapshot, id))
  const taken = snapshot.log.findLast((e) => e.reason === 'snatch' && e.from === victim)?.amount ?? need
  return (
    <section className={victim ? 'card tribute reveal short' : 'card tribute reveal'} role="status" aria-label="Kết quả góp cống" data-testid="tribute-reveal">
      <header>
        <img src={rong} alt="" width={56} height={56} draggable={false} />
        <div>
          <h2>{victim ? `Thiếu ${cr(need - total)}, rồng quắp ${name(victim)}!` : 'Đủ cống, rồng tha cả xóm'}</h2>
          <p>{victim ? `Mất ${cr(taken)}. Các nhà khác mất phần đã góp.` : `Cả xóm góp ${cr(total)}, rồng cần ${cr(need)}.`}</p>
        </div>
      </header>
      <ul className="payers">
        {seats.map((id, i) => (
          <li key={id} className={id === victim ? 'caught' : ''}>
            <Portrait character={snapshot.players[id]?.character ?? ''} mood={id === victim ? 'trouble' : gave[i]! * seats.length > need ? 'win' : 'idle'} size={34} />
            <span>
              {id === me ? 'Bạn' : playerName(snapshot, id)}
              <small>Góp {cr(gave[i]!)}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
