import type { GameSnapshot } from '@benden/protocol'
import { SIGNAL_FEE } from '@benden/rules'
import { Portrait } from './Portrait'
import { PASS_NAME, cr, playerName } from './text'

type Item = { id: 'pass' | 'scale'; name: string; count: number; does: string; when: string }

/** Những món một người đang giữ (CN-25/AC-30); món mới có công dụng để dành thì thêm vào đây. */
export function bagOf(p: { cards: readonly string[]; scale: boolean }): Item[] {
  const items: Item[] = [
    { id: 'pass', name: PASS_NAME, count: p.cards.length, does: `Đang ở Đảo Mất Sóng thì dùng để ra, khỏi trả ${cr(SIGNAL_FEE)}.`, when: 'Bán hay đổi được trong Giao dịch.' },
    { id: 'scale', name: 'Vảy Rồng', count: Number(p.scale), does: 'Lần trả thuê kế tiếp được miễn, thuê cao mấy cũng miễn.', when: 'Tự dùng, không cần bấm. Mỗi người giữ một chiếc.' },
  ]
  return items.filter((x) => x.count > 0)
}

export const bagCount = (p: { cards: readonly string[]; scale: boolean }) => bagOf(p).reduce((n, x) => n + x.count, 0)

const ART = {
  pass: (
    <>
      <rect x="3" y="7" width="34" height="26" rx="5" fill="#F4A62A" />
      <path d="M3 14h34v5H3z" fill="#1B2A4A" />
      <path d="M9 26h12M9 30h7" stroke="#1B2A4A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="30" cy="27" r="3.4" fill="#fff" />
    </>
  ),
  scale: (
    <>
      <path d="M4 8Q20 0 36 8 35 28 20 38 5 28 4 8Z" fill="#1FA39A" />
      <path d="M10 11Q20 6 30 11 29 24 20 31 11 24 10 11Z" fill="#5FD0C4" />
      <path d="M20 9v20" stroke="#1FA39A" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
}

/** Balo của mình; bên dưới là đồ người khác đang giữ, để biết mà rủ đổi. `onUse`: đang dùng được thẻ thông hành. */
export function BagPanel({ snapshot, me, onUse }: { snapshot: GameSnapshot; me: string; onUse?: () => void }) {
  const mine = bagOf(snapshot.players[me]!)
  const others = snapshot.order.flatMap((id) => {
    const p = snapshot.players[id]
    const items = !p || p.bankrupt || id === me ? [] : bagOf(p)
    return items.length > 0 ? [{ id, character: p!.character, items }] : []
  })
  return (
    <>
      {mine.length === 0 && (
        <p className="intro" data-testid="bag-empty">
          Balo đang trống. {PASS_NAME} có trong thẻ Hên Xui, Trời Ơi và vali dạt bờ; Vảy Rồng có trong vali và ở ô Vảy Rồng sau khi đảo vỡ.
        </p>
      )}
      <ul className="bag">
        {mine.map((x) => (
          <li key={x.id} data-testid={`bag-${x.id}`}>
            <svg viewBox="0 0 40 40" aria-hidden="true">{ART[x.id]}</svg>
            <div>
              <strong>
                {x.name}
                {x.count > 1 && ` × ${x.count}`}
              </strong>
              <p>{x.does}</p>
              <small>{x.when}</small>
              {x.id === 'pass' && onUse && (
                <button className="primary" onClick={onUse} data-testid="bag-use">
                  Dùng ngay
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <>
          <h3 className="bag-others">Người khác đang giữ</h3>
          <ul className="bag" data-testid="bag-others">
            {others.map(({ id, character, items }) => (
              <li key={id}>
                <Portrait character={character} mood="idle" size={34} />
                <div>
                  <strong>{playerName(snapshot, id)}</strong>
                  <p>{items.map((x) => (x.count > 1 ? `${x.name} × ${x.count}` : x.name)).join(', ')}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
