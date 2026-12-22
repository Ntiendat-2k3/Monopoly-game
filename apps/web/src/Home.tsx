import { useEffect, useState } from 'react'
import { MY_GAMES_PATH, type JoinError, type MyGamesResponse } from '@benden/protocol'
import { AUTH_DEV, getToken, saveDisplayName, sendEmailLink, signInWithGoogle, signOut, urlName, type SessionUser } from './net/auth'
import { SERVER_URL } from './net/useGame'
import { METER_ON } from './perf'

/** Địa chỉ trang với tham số mới; chế độ thử giữ `?name=` để vẫn là tài khoản đó, đang đo thì giữ `?do=1`. */
export function pageUrl(params: { room?: string; create?: boolean }): string {
  const q = new URLSearchParams()
  if (params.room) q.set('room', params.room)
  if (params.create) q.set('create', '1')
  if (METER_ON) q.set('do', '1')
  const name = urlName()
  if (AUTH_DEV && name) q.set('name', name)
  const s = q.toString()
  return `/${s ? `?${s}` : ''}`
}

/** Chữ của lỗi vào phòng (spec CN-11 mục 7.2). `auth-failed` về màn đăng nhập, không có chữ. */
export const JOIN_ERROR_TEXT: Record<Exclude<JoinError, 'auth-failed'>, string> = {
  'not-found': 'Không tìm thấy phòng',
  'room-full': 'Phòng đã đủ 4 người',
  'no-seat': 'Ván đã bắt đầu, bạn không có ghế trong phòng này',
}

export async function logout(leave?: () => Promise<void>) {
  await leave?.()
  await signOut()
  location.assign(AUTH_DEV ? '/' : pageUrl({}))
}

/** Màn đăng nhập: Google hoặc link gửi qua email; quay về đúng địa chỉ hiện tại (giữ `?room=`). */
export function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="screen" data-testid="login">
      <h1>Bến Đèn</h1>
      <button className="primary" onClick={() => void signInWithGoogle()}>
        Đăng nhập bằng Google
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setError(null)
          sendEmailLink(email.trim())
            .then(() => setSent(email.trim()))
            .catch(() => setError('Chưa gửi được link, thử lại'))
        }}
      >
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit">Gửi link đăng nhập</button>
      </form>
      {sent && <p>Đã gửi link tới {sent}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  )
}

/** Ván chưa kết thúc mà tài khoản có ghế, ván có lệnh gần nhất trước (YC-27). */
async function myGames(): Promise<MyGamesResponse['games']> {
  const token = await getToken()
  const name = urlName()
  const url = new URL(MY_GAMES_PATH, SERVER_URL)
  if (!token && name) url.searchParams.set('name', name)
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) return []
  return ((await res.json()) as MyGamesResponse).games
}

/** Màn đầu khi không có mã phòng: Chơi tiếp (nếu có ghế), tên hiển thị, Tạo phòng mới, Đăng xuất. */
export function Home({ user, name, onCreate }: { user: SessionUser; name: string; onCreate: (name: string) => void }) {
  const [games, setGames] = useState<MyGamesResponse['games'] | null>(null)
  const [draft, setDraft] = useState(name)
  useEffect(() => {
    myGames()
      .then(setGames)
      .catch(() => setGames([]))
  }, [user.uid])
  const latest = games?.[0]
  return (
    <div className="screen" data-testid="home">
      <h1>Bến Đèn</h1>
      {latest && (
        <button className="primary" data-testid="continue" onClick={() => location.assign(pageUrl({ room: latest.gameId }))}>
          Chơi tiếp
        </button>
      )}
      <label>
        Tên hiển thị{' '}
        <input
          data-testid="display-name"
          maxLength={24}
          value={draft}
          readOnly={AUTH_DEV}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <button
        className={latest ? '' : 'primary'}
        data-testid="create-room"
        onClick={() => {
          const n = draft.trim().slice(0, 24) || name
          if (!AUTH_DEV) saveDisplayName(n)
          onCreate(n)
        }}
      >
        Tạo phòng mới
      </button>
      <button data-testid="logout" onClick={() => void logout()}>
        Đăng xuất
      </button>
    </div>
  )
}
