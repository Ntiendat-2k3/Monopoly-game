import { Suspense, useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, OrthographicCamera } from '@react-three/drei'
import { BOARD, HOTEL_LEVEL } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { Board, type Levels } from './board/Board'
import { TOKEN_COLORS, Tokens } from './board/Tokens'
import { useGame } from './net/useGame'

/** Bàn mẫu để soi bố cục nhà (chỉ ở trình duyệt, chưa đi qua server). */
const DEMO_LEVELS: Levels = { 1: 1, 2: 2, 4: 3, 5: 4, 7: HOTEL_LEVEL, 21: 2, 23: HOTEL_LEVEL }

const STATUS_TEXT = {
  connecting: 'Đang kết nối…',
  online: 'Đã kết nối',
  reconnecting: 'Mất mạng, đang nối lại…',
  offline: 'Không kết nối được máy chủ',
} as const

function playerName() {
  const fromUrl = new URLSearchParams(location.search).get('name')
  return (fromUrl ?? 'Kính').slice(0, 24)
}

/** frameloop="demand": vẽ lại khi trạng thái ván đổi. */
function Invalidate({ deps }: { deps: unknown }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [deps, invalidate])
  return null
}

/** Chữ cạnh tên khi đang chọn người đi trước. */
function orderNote(p: GameSnapshot['players'][string]) {
  if (p.mustReroll && p.orderRoll === 0) return ' · tung lại'
  return p.orderRoll > 0 ? ` · tung ${p.orderRoll}` : ' · chưa tung'
}

/** Mình còn phải tung chọn thứ tự không: chưa có kết quả, và thuộc nhóm bằng tổng nếu đang có nhóm đó. */
function mustOrderRoll(snapshot: GameSnapshot, me: string | null) {
  const mine = me ? snapshot.players[me] : undefined
  if (!mine || mine.orderRoll > 0) return false
  const tieRunning = Object.values(snapshot.players).some((p) => p.mustReroll)
  return !tieRunning || mine.mustReroll
}

function PlayersPanel({ snapshot, me }: { snapshot: GameSnapshot; me: string | null }) {
  // Màu theo thứ tự ghế (khớp quân trên bàn); khi đang chơi thì xếp theo thứ tự lượt.
  const seats = Object.keys(snapshot.players)
  const ids = snapshot.phase === 'playing' ? snapshot.order.filter((id) => snapshot.players[id]) : seats
  return (
    <ul className="players" data-testid="players">
      {ids.map((id) => {
        const p = snapshot.players[id]!
        const color = TOKEN_COLORS[seats.indexOf(id) % TOKEN_COLORS.length]
        return (
          <li key={id} className={id === snapshot.turn ? 'turn' : undefined} data-testid="player">
            <span className="dot" style={{ background: color }} />
            <span>
              {p.name}
              {id === me ? ' (bạn)' : ''}
              {snapshot.phase === 'order' ? orderNote(p) : ''}
              {p.signalLost ? ' · mất tín hiệu' : ''}
              {!p.connected ? ' · mất kết nối' : ''}
            </span>
            <span className="credits" data-testid="position">
              ô {String(p.position).padStart(2, '0')} · {p.credits} CR
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export default function App() {
  const [levels, setLevels] = useState<Levels>(DEMO_LEVELS)
  const { status, snapshot, sessionId, lastResult, orderRoll, roll, endTurn } = useGame(playerName())
  const lots = BOARD.filter((t) => t.kind === 'lot')
  const online = status === 'online'
  const playing = snapshot?.phase === 'playing'
  const myTurn = !!snapshot && playing && snapshot.turn === sessionId
  const enoughPlayers = !!snapshot && Object.keys(snapshot.players).length >= 2
  const canOrderRoll = !!snapshot && enoughPlayers && mustOrderRoll(snapshot, sessionId)

  return (
    <div className="app">
      <Canvas frameloop="demand" dpr={[1, 1.5]}>
        <color attach="background" args={['#101326']} />
        <OrthographicCamera makeDefault position={[8, 8, 8]} zoom={95} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 10, 4]} intensity={1.6} />
        <Suspense fallback={null}>
          <Board levels={levels} />
        </Suspense>
        {snapshot && <Tokens snapshot={snapshot} />}
        <Invalidate deps={snapshot} />
        <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.4} />
      </Canvas>
      <aside className="panel">
        <h1>Bến Đèn</h1>
        <p data-testid="status">{STATUS_TEXT[status]}</p>
        {snapshot && (
          <>
            <p data-testid="phase">{playing ? 'Đang chơi' : 'Đang chọn người đi trước'}</p>
            <PlayersPanel snapshot={snapshot} me={sessionId} />
            {!playing && (
              <button className="primary" disabled={!canOrderRoll || !online} onClick={orderRoll} data-testid="order-roll">
                {!enoughPlayers ? 'Chờ thêm người' : canOrderRoll ? 'Tung chọn thứ tự' : 'Đã tung, chờ người khác'}
              </button>
            )}
            {playing &&
              (myTurn && snapshot.turnStep === 'end' ? (
                <button className="primary" disabled={!online} onClick={endTurn} data-testid="end-turn">
                  Kết thúc lượt
                </button>
              ) : (
                <button className="primary" disabled={!myTurn || !online} onClick={roll} data-testid="roll">
                  {myTurn ? 'Tung xúc xắc' : 'Chờ lượt'}
                </button>
              ))}
            <p data-testid="last-roll">
              {snapshot.lastRoll.length ? `Lần tung gần nhất: ${snapshot.lastRoll.join(' + ')}` : 'Chưa ai tung'}
            </p>
            {lastResult && !lastResult.ok && <p className="warn">Lệnh bị từ chối: {lastResult.reason}</p>}
          </>
        )}
        <h2>Xem thử nhà (chỉ trên máy này)</h2>
        <ul>
          {lots.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => setLevels((l) => ({ ...l, [t.id]: ((l[t.id] ?? 0) + 1) % (HOTEL_LEVEL + 1) }))}
              >
                {String(t.id).padStart(2, '0')} {t.name}: {levels[t.id] === HOTEL_LEVEL ? 'HOTEL' : `${levels[t.id] ?? 0} nhà`}
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
