import { useEffect, useState } from 'react'
import { Gate, Home, Login, Splash } from './Home'
import { loadGame, warmUp, type GameComponent } from './load'
import { displayName, useSession } from './net/auth'
import type { GameTarget } from './net/useGame'
import { markInteractive } from './perf'
import { useScreen } from './settings'

/** Mục tiêu khi mở trang: `?room=` thì vào phòng đó, `?create=1` thì tạo phòng, không có thì màn đầu. */
function initialTarget(): GameTarget | null {
  const q = new URLSearchParams(location.search)
  const room = q.get('room')
  if (room) return { kind: 'join', roomId: room }
  if (q.get('create')) return { kind: 'create' }
  return null
}

/** Phần trong phòng nằm ở gói riêng: màn đăng nhập và màn đầu không phải chờ nó (CN-17/AC-13). */
function Room({ target, name }: { target: GameTarget; name: string }) {
  const [Game, setGame] = useState<GameComponent | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    loadGame().then(
      (game) => alive && setGame(() => game),
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [])
  if (failed)
    return (
      <Gate testId="load-failed" cast="duo">
        <p className="error">Chưa tải được ván, kiểm tra mạng rồi thử lại</p>
        <button className="primary" onClick={() => location.reload()}>
          Thử lại
        </button>
      </Gate>
    )
  return Game ? <Game target={target} name={name} /> : <Splash waiting />
}

/** Đăng nhập → màn đầu (không có mã phòng) → bàn (CN-11). */
export default function App() {
  const session = useSession()
  useScreen()
  const [target, setTarget] = useState<GameTarget | null>(initialTarget)
  const [name, setName] = useState<string | null>(null)
  const firstScreen = session.ready && (!session.user || !target)
  useEffect(() => {
    if (!firstScreen) return
    markInteractive()
    warmUp()
  }, [firstScreen])
  if (!session.ready) return <Splash />
  if (!session.user) return <Login />
  const shown = name ?? displayName(session.user)
  if (!target)
    return (
      <Home
        user={session.user}
        name={shown}
        onCreate={(n) => {
          setName(n)
          setTarget({ kind: 'create' })
        }}
        onJoin={(n, code) => {
          setName(n)
          setTarget({ kind: 'join', roomId: code })
        }}
      />
    )
  return <Room target={target} name={shown} />
}
