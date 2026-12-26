import { useEffect, useState, type ReactNode } from 'react'
import { Waiting } from './Waiting'
import { MY_GAMES_PATH, type JoinError, type MyGamesResponse } from '@benden/protocol'
import { askInstall, useInstallWay } from './install'
import { AUTH_DEV, getToken, mailLinkFailed, saveDisplayName, sendEmailLink, signInWithGoogle, signOut, urlName, type SessionUser } from './net/auth'
import { sendFailure } from './net/mailLink'
import { SERVER_URL } from './net/server'
import { METER_ON } from './perf'
import { Figure, Portrait } from './Portrait'
import { RulesButton } from './Rules'
import nightTall from './assets/nen-doc.webp?url'
import nightWide from './assets/nen-ngang.webp?url'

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
  'too-many': 'Bạn vào phòng dồn dập quá, chờ một phút rồi thử lại',
  'no-seat': 'Ván đã bắt đầu, bạn không có ghế trong phòng này',
}

const CODE_LENGTH = 5
/** Ván tạo trước khi có mã 5 số vẫn mang mã dài, chỉ vào được bằng link. */
export const isRoomCode = (roomId: string) => /^\d{5}$/.test(roomId)

/** Ô nhập mã phòng bạn đọc cho (BR-CN11-07); dán cả link mời cũng được. `current`: đang ngồi trong phòng này, ô nhập thu gọn để sang phòng khác. */
export function JoinByCode({ onJoin, current, busy = false }: { onJoin: (code: string) => void; current?: string; busy?: boolean }) {
  const [code, setCode] = useState('')
  const small = current !== undefined
  const ready = isRoomCode(code) && code !== current && !busy
  return (
    <form
      className="join-code"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onJoin(code)
      }}
    >
      <input
        data-testid="room-code-input"
        aria-label={small ? 'Mã phòng khác, 5 số' : 'Mã phòng 5 số'}
        placeholder={small ? 'Mã khác' : 'Mã phòng 5 số'}
        inputMode="numeric"
        enterKeyHint="go"
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
      />
      <button type="submit" className="soft" disabled={!ready} aria-label={small ? 'Vào phòng khác' : undefined} data-testid="join-code">
        {small ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h13M12 5.5l6.500 6.500-6.500 6.500" />
          </svg>
        ) : (
          'Vào phòng'
        )}
      </button>
    </form>
  )
}

export async function logout(leave?: () => Promise<void>) {
  await leave?.()
  await signOut()
  location.assign(AUTH_DEV ? '/' : pageUrl({}))
}

/** Rời phòng về màn đầu, vẫn đăng nhập (YC-108). */
export async function goHome(leave: () => Promise<void>) {
  await leave()
  location.assign(pageUrl({}))
}

function Night() {
  return (
    <picture>
      <source media="(orientation: portrait)" srcSet={nightTall} />
      <img className="night" src={nightWide} alt="" />
    </picture>
  )
}

/** Màn chờ: giống hệt phần có sẵn trong index.html, để lúc React nhận trang không chớp. */
export function Splash({ waiting = false }: { waiting?: boolean }) {
  return (
    <div className="gate trio splash">
      <Night />
      <div className="gate-main">
        <header>
          <h1 className="logo">Cháy Túi</h1>
          <p className="slogan">Bạn bè là nhất thời, tiền thuê là mãi mãi.</p>
        </header>
        {waiting && <Waiting label="Đang vào phòng…" />}
      </div>
    </div>
  )
}

/** Khung chung của màn đăng nhập, màn đầu, màn báo lỗi: bến cảng đêm, tên game, nhân vật, thẻ kem. */
export function Gate({ testId, cast, corner, children }: { testId: string; cast: 'trio' | 'duo'; corner?: ReactNode; children: ReactNode }) {
  return (
    <div className={`gate ${cast}`} data-testid={testId}>
      <Night />
      <div className="gate-main">
        <header>
          <h1 className="logo">Cháy Túi</h1>
          {corner}
          <p className="slogan">Bạn bè là nhất thời, tiền thuê là mãi mãi.</p>
        </header>
        <div className="cast" aria-hidden="true">
          {cast === 'trio' ? (
            <>
              <Figure character="lua" className="right" />
              <Figure character="kinh" className="left" />
              <Figure character="song" mood="win" className="mid" />
            </>
          ) : (
            <Figure character="muc" mood="win" className="mid" />
          )}
        </div>
        <div className="card">{children}</div>
      </div>
    </div>
  )
}

const GoogleMark = () => (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 48 48">
    <path fill="#4285F4" d="M45 24.5c0-1.6-.1-2.8-.4-4H24v7.5h12c-.2 2-1.5 5-4.5 7l6.9 5.3c4.100-3.700 6.600-9.200 6.600-15.800z" />
    <path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.300l-6.900-5.400c-1.900 1.300-4.400 2.200-7.600 2.200-5.800 0-10.700-3.800-12.500-9.100l-7.100 5.500C8 41.100 15.400 46 24 46z" />
    <path fill="#FBBC05" d="M11.500 28.400a13.500 13.500 0 0 1 0-8.700l-7.100-5.500a22 22 0 0 0 0 19.700z" />
    <path fill="#EA4335" d="M24 10.500c4.100 0 6.900 1.800 8.500 3.300l6.200-6C34.900 4.200 29.900 2 24 2 15.400 2 8 6.900 4.400 14.200l7.100 5.500C13.300 14.300 18.200 10.500 24 10.500z" />
  </svg>
)

/** Màn đăng nhập: Google hoặc link gửi qua email; quay về đúng địa chỉ hiện tại (giữ `?room=`). */
export function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(() => (mailLinkFailed() ? 'Link này dùng rồi hoặc hết hạn. Nhập email để lấy link mới nhé' : null))
  const [busy, setBusy] = useState(false)
  const send = () => {
    setError(null)
    setBusy(true)
    sendEmailLink(email.trim())
      .then(() => setSent(email.trim()))
      .catch((err: { code?: string }) => setError(sendFailure(err.code)))
      .finally(() => setBusy(false))
  }
  return (
    <Gate testId="login" cast="trio">
      {sent ? (
        <>
          <div className="mail-sent">
            <Portrait character="muc" mood="collect" size={76} />
            <div>
              <h2>Thư đã gửi đi rồi</h2>
              <p>
                Mở hộp thư {sent}, bấm nút <b>Vào chơi</b> trong thư mới nhất. Đừng bấm “Opt out” ở cuối thư. Không thấy thì ngó hộp thư rác giùm Mực.
              </p>
            </div>
          </div>
          <button className="soft" disabled={busy} onClick={send}>
            Gửi lại
          </button>
          <button className="plain" onClick={() => setSent(null)}>
            Dùng cách khác
          </button>
        </>
      ) : (
        <>
          <button className="google" onClick={() => void signInWithGoogle()}>
            <GoogleMark />
            Đăng nhập bằng Google
          </button>
          <p className="or">hoặc dùng email</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <input type="email" required aria-label="Email" placeholder="Email của bạn" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" className="primary" disabled={busy}>
              {busy ? 'Đang gửi…' : 'Gửi link đăng nhập'}
            </button>
          </form>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="about">
        Cháy Túi là game cờ tỷ phú 3D chơi với bạn bè. <a href="/quyen-rieng-tu.html">Quyền riêng tư</a>
      </p>
    </Gate>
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

/** Cài game thành ứng dụng trên máy (CN-25/AC-29); máy không cài được hay đã cài rồi thì không hiện. */
function InstallButton() {
  const way = useInstallWay()
  const [guiding, setGuiding] = useState(false)
  if (!way) return null
  if (way === 'guide' && guiding)
    return (
      <p className="about" data-testid="install-guide" role="status">
        Mở trang này bằng Safari, bấm nút <b>Chia sẻ</b>, rồi chọn <b>Thêm vào MH chính</b>.
      </p>
    )
  return (
    <button className="plain" data-testid="install" onClick={() => (way === 'ask' ? askInstall() : setGuiding(true))}>
      Cài game vào máy
    </button>
  )
}

/** Màn đầu khi không có mã phòng: Chơi tiếp (nếu có ghế), Tạo phòng mới, nhập mã phòng, tên hiển thị, Đăng xuất. */
export function Home({ user, name, onCreate, onJoin }: { user: SessionUser; name: string; onCreate: (name: string) => void; onJoin: (name: string, code: string) => void }) {
  const [games, setGames] = useState<MyGamesResponse['games'] | null>(null)
  const [draft, setDraft] = useState(name)
  useEffect(() => {
    myGames()
      .then(setGames)
      .catch(() => setGames([]))
  }, [user.uid])
  const latest = games?.[0]
  const keepName = () => {
    const n = draft.trim().slice(0, 24) || name
    if (!AUTH_DEV) saveDisplayName(n)
    return n
  }
  return (
    <Gate
      testId="home"
      cast="duo"
      corner={
        <button className="pill" data-testid="logout" onClick={() => void logout()}>
          Đăng xuất
        </button>
      }
    >
      {latest && (
        <button className="primary resume-game" data-testid="continue" onClick={() => location.assign(pageUrl({ room: latest.gameId }))}>
          <strong>Chơi tiếp</strong>
          <span>{latest.phase === 'lobby' ? 'Phòng chờ còn giữ ghế cho bạn' : 'Ván cũ còn đó, nợ nần cũng còn đó'}</span>
        </button>
      )}
      <div className="create">
        <button className={latest ? 'soft' : 'primary'} data-testid="create-room" onClick={() => onCreate(keepName())}>
          Tạo phòng mới
        </button>
        <RulesButton className="soft" />
      </div>
      <JoinByCode onJoin={(code) => onJoin(keepName(), code)} />
      <label>
        Tên bạn bè sẽ thấy
        <input data-testid="display-name" maxLength={24} value={draft} readOnly={AUTH_DEV} onChange={(e) => setDraft(e.target.value)} />
      </label>
      <InstallButton />
    </Gate>
  )
}
