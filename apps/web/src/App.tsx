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

function PlayersPanel({ snapshot, me }: { snapshot: GameSnapshot; me: string | null }) {
  const ids = Object.keys(snapshot.players)
  return (
    <ul className="players" data-testid="players">
      {ids.map((id, i) => {
        const p = snapshot.players[id]!
        return (
          <li key={id} className={id === snapshot.turn ? 'turn' : undefined} data-testid="player">
            <span className="dot" style={{ background: TOKEN_COLORS[i % TOKEN_COLORS.length] }} />
            <span>
              {p.name}
              {id === me ? ' (bạn)' : ''}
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
  const { status, snapshot, sessionId, lastResult, roll } = useGame(playerName())
  const lots = BOARD.filter((t) => t.kind === 'lot')
  const myTurn = !!snapshot && snapshot.turn === sessionId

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
            <PlayersPanel snapshot={snapshot} me={sessionId} />
            <button className="primary" disabled={!myTurn || status !== 'online'} onClick={roll} data-testid="roll">
              {myTurn ? 'Tung xúc xắc' : 'Chờ lượt'}
            </button>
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
