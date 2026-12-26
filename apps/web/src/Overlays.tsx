import { useEffect, useState } from 'react'
import { CARDS, CARD_CHOICES, DECK_NAMES, deckOf, type DeckId } from '@benden/rules'
import type { CardSnapshot, GameSnapshot } from '@benden/protocol'
import cop from './assets/nhan-vat/cai-nguc.svg?url'
import { Portrait } from './Portrait'
import { effectText } from './text'
import { COP } from './lines'
import { say } from './talk'
import { utterance } from './voice'

// Hai màn phủ lên bàn, chỉ người tới lượt thấy: cai ngục (CN-06) và chọn lá (CN-07).

/** Các dòng "không chịu đi" liền nhau ở cuối nhật ký, tức là của lần bị bắt này. */
function refusals(s: GameSnapshot, me: string) {
  const last = s.log.findLastIndex((e) => e.reason !== 'refuse' || e.from !== me)
  return s.log.slice(last + 1)
}

/** Cai ngục tới bắt (YC-88). Không nhắc chuyện mất tiền trước khi bấm (BR-CN06-M3). */
export function Arrest({ snapshot, me, busy, aloud, onGo, onRefuse }: { snapshot: GameSnapshot; me: string; busy: boolean; aloud: boolean; onGo: () => void; onRefuse: () => void }) {
  const refused = refusals(snapshot, me)
  const last = refused[refused.length - 1]
  const at = refused.length === 0 ? 0 : 1 + ((refused.length - 1) % (COP.length - 1))
  const line = COP[at]!
  const mine = last ? utterance(snapshot, me, last) : null
  const reply = mine?.id
  const who = mine?.who
  const times = refused.length
  // Mình than trước, cai ngục đáp sau.
  useEffect(() => {
    if (aloud) void say([...(who && reply ? [{ who, id: reply }] : []), { who: 'cai-nguc', id: `cop-${at}` }])
  }, [aloud, who, reply, at, times])
  return (
    <div className="over cop" role="dialog" aria-label="Cai ngục" data-testid="arrest">
      <p className="say" key={line}>
        {line}
      </p>
      <img src={cop} alt="Cai ngục" draggable={false} />
      {last && (
        <div className="back-talk" key={last.seq}>
          <Portrait character={snapshot.players[me]?.character ?? ''} mood="pay" size={52} />
          <p className="bubble" role="status" data-testid="arrest-speech">
            {mine?.text}
          </p>
        </div>
      )}
      <div className="go">
        <button disabled={busy} onClick={onRefuse} data-testid="refuse-jail">
          Không đi
        </button>
        <button className="primary" disabled={busy} onClick={onGo} data-testid="go-jail">
          Đi
        </button>
      </div>
    </div>
  )
}

const MARK: Record<DeckId, string> = {
  'hen-xui': 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 6 7 4.5S9 2 10 3.5 12 7 12 7ZM12 7c3 0 5-1 5-2.5S15 2 14 3.5 12 7 12 7Z',
  'troi-oi': 'M7 14a4 4 0 0 1 .5-8A5.5 5.5 0 0 1 18 7.5 3.3 3.3 0 0 1 17.5 14M13 10l-3 5h4l-3 6',
}

/** Bốn lá úp; `flipped` là kết quả máy chủ vừa trả: lá đã chọn lật ra, ba lá kia lật mờ (YC-89). */
/** Khớp với hoạt ảnh `flip` trong CSS. */
const FLIP_MS = 320

export function PickCard({ deck: at, flipped, busy, still, onPick }: { deck: DeckId; flipped: CardSnapshot | null; busy: boolean; still: boolean; onPick: (index: number) => void }) {
  const deck = flipped ? deckOf(flipped.card) : at
  const taken = flipped ? CARDS[flipped.card] : undefined
  // Lá lật hẳn rồi mới đọc tên lên.
  const [turned, setTurned] = useState(false)
  const up = !!flipped
  useEffect(() => {
    if (!up) return setTurned(false)
    const timer = setTimeout(() => setTurned(true), still ? 0 : FLIP_MS)
    return () => clearTimeout(timer)
  }, [up, still])
  return (
    <div className={`over cards ${deck}`} role="dialog" aria-label={DECK_NAMES[deck]} data-testid="pick-card">
      <h2>{DECK_NAMES[deck]}</h2>
      <p className="ask" role="status">
        {!taken ? 'Chọn một lá, may rủi tự chịu.' : turned ? `Bạn lật trúng ${taken.name}` : 'Lật nào…'}
      </p>
      <ol>
        {Array.from({ length: CARD_CHOICES }, (_, i) => {
          const card = CARDS[flipped?.offer[i] ?? '']
          const mine = flipped?.index === i
          return (
            <li key={i} className={card ? (mine ? 'face taken' : 'face') : ''}>
              {card ? (
                <div className="paper" data-testid={mine ? 'card-taken' : undefined}>
                  <strong>{card.name}</strong>
                  <span>{card.text}</span>
                  <b>{effectText(card.effect)}</b>
                </div>
              ) : (
                <button disabled={busy} onClick={() => onPick(i)} aria-label={`Lá thứ ${i + 1}`} data-testid={`card-${i}`}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d={MARK[deck]} />
                  </svg>
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
