import { CHARACTERS, MIN_PLAYERS } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { characterName } from './characters'
import { Portrait } from './Portrait'

const SEATS = 4

/** Phòng chờ (CN-20): ghế, nhân vật, Sẵn sàng. Mọi người sẵn sàng thì máy chủ tự bắt đầu ván. */
export function Lobby({
  snapshot,
  me,
  online,
  onPick,
  onReady,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onPick: (character: string) => void
  onReady: (ready: boolean) => void
}) {
  const seats = Object.entries(snapshot.players)
  const mine = me ? snapshot.players[me] : undefined
  const ready = seats.filter(([, p]) => p.ready).length
  return (
    <div className="lobby">
      <ul className="players" data-testid="players">
        {seats.map(([id, p]) => (
          <li key={id} data-testid="player">
            <Portrait character={p.character} mood={p.ready ? 'turn' : 'idle'} size={36} />
            <span>
              {p.name}
              {id === me ? ' (bạn)' : ''} · {characterName(p.character)}
            </span>
            <span className={p.ready ? 'ready' : 'waiting'}>
              {!p.connected ? 'Mất kết nối' : p.ready ? 'Sẵn sàng' : 'Chưa sẵn sàng'}
            </span>
          </li>
        ))}
        {Array.from({ length: SEATS - seats.length }, (_, i) => (
          <li key={i} className="empty" data-testid="empty-seat">
            <span />
            <span>Ghế trống</span>
          </li>
        ))}
      </ul>
      {mine && (
        <>
          <h2>Chọn nhân vật</h2>
          <div className="characters">
            {CHARACTERS.map((c) => {
              const taken = seats.some(([id, p]) => id !== me && p.character === c.id)
              return (
                <button
                  key={c.id}
                  data-testid={`pick-${c.id}`}
                  aria-pressed={mine.character === c.id}
                  disabled={!online || taken || mine.ready}
                  onClick={() => onPick(c.id)}
                >
                  <Portrait character={c.id} mood={mine.character === c.id ? 'turn' : 'idle'} size={64} />
                  {c.name}
                </button>
              )
            })}
          </div>
          <button className={mine.ready ? '' : 'primary'} disabled={!online} onClick={() => onReady(!mine.ready)} data-testid="ready">
            {mine.ready ? 'Bỏ sẵn sàng' : 'Sẵn sàng'}
          </button>
          <p data-testid="lobby-hint">
            {seats.length < MIN_PLAYERS
              ? `Chờ thêm người (cần ít nhất ${MIN_PLAYERS})`
              : `Ván bắt đầu khi mọi người sẵn sàng (${ready}/${seats.length})`}
          </p>
        </>
      )}
    </div>
  )
}
