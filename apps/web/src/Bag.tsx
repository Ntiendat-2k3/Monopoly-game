import type { GameSnapshot } from '@benden/protocol'
import { SIGNAL_FEE } from '@benden/rules'
import { Portrait } from './Portrait'
import { PASS_NAME, cr, playerName } from './text'

type Item = { id: 'pass' | 'scale' | 'half' | 'pardon' | 'rainbow'; name: string; count: number; does: string; when: string }

/** Những món một người đang giữ (CN-25/AC-30); món mới có công dụng để dành thì thêm vào đây. */
type Holder = { cards: readonly string[]; scale: boolean; half?: boolean; pardon?: boolean; rainbow?: boolean }
export function bagOf(p: Holder): Item[] {
  const items: Item[] = [
    { id: 'pass', name: PASS_NAME, count: p.cards.length, does: `Đang ở Đảo Mất Sóng thì dùng để ra, khỏi trả ${cr(SIGNAL_FEE)}.`, when: 'Bán hay đổi được trong Giao dịch.' },
    { id: 'scale', name: 'Vảy Rồng', count: Number(p.scale), does: 'Lần trả thuê kế tiếp được miễn, thuê cao mấy cũng miễn.', when: 'Tự dùng, không cần bấm. Mỗi người giữ một chiếc.' },
    { id: 'half', name: 'Nửa Thuê', count: Number(!!p.half), does: 'Lần trả thuê kế tiếp còn một nửa.', when: 'Tự dùng. Chỗ đang giảm nửa sẵn thì thẻ được giữ lại.' },
    { id: 'pardon', name: 'Tòa Sen', count: Number(!!p.pardon), does: 'Lần rồng đòi cống kế tiếp, bạn khỏi góp.', when: 'Tự dùng, không cần bấm.' },
    { id: 'rainbow', name: 'Cầu Vồng', count: Number(!!p.rainbow), does: 'Lượt sau tự chọn đi 2 đến 12 ô, khỏi tung.', when: 'Tới lượt là được chọn.' },
  ]
  return items.filter((x) => x.count > 0)
}

export const bagCount = (p: Holder) => bagOf(p).reduce((n, x) => n + x.count, 0)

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
  half: (
    <>
      <path d="M20 2l5.300 11.200 12.200 1.600-9 8.400 2.300 12.100L20 29.300 9.200 35.300l2.300-12.100-9-8.400 12.200-1.600Z" fill="#F2B93B" stroke="#2B2350" strokeWidth="2" strokeLinejoin="round" />
      <text x="20" y="25" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2B2350">
        1/2
      </text>
    </>
  ),
  pardon: (
    <g fill="#E77FA6" stroke="#2B2350" strokeWidth="2" strokeLinejoin="round">
      <path d="M20 33Q4 32 3 18 16 18 20 33ZM20 33Q36 32 37 18 24 18 20 33Z" />
      <path d="M20 33Q8 22 11 9 21 16 20 33ZM20 33Q32 22 29 9 19 16 20 33Z" />
      <path d="M20 33Q12 18 20 4 28 18 20 33Z" />
    </g>
  ),
  rainbow: (
    <g fill="none" strokeWidth="5">
      <path d="M4 31a16 16 0 0 1 32 0" stroke="#E5484D" />
      <path d="M9 31a11 11 0 0 1 22 0" stroke="#F2B93B" />
      <path d="M14 31a6 6 0 0 1 12 0" stroke="#3FA66B" />
    </g>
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
          Balo đang trống. {snapshot.isle === 'tet' ? `${PASS_NAME} có trong thẻ Hên Xui, Trời Ơi và cành lộc; Vảy Rồng có trong cành lộc.` : `${PASS_NAME} có trong thẻ Hên Xui, Trời Ơi và vali dạt bờ; Vảy Rồng có trong vali và ở ô Vảy Rồng sau khi đảo vỡ.`}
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
