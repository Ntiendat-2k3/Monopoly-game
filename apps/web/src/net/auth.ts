import { useEffect, useState } from 'react'
import { AuthClient, type User } from '@supabase/auth-js'
import { readMailLink } from './mailLink'

const SUPABASE_URL: string | undefined = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** Chưa đặt Supabase: chế độ thử, tài khoản lấy từ `?name=` (BR-CN11-06). */
export const AUTH_DEV = !SUPABASE_URL || !SUPABASE_KEY

/** Chỗ supabase-js cất phiên; giữ nguyên tên để người đã đăng nhập không phải đăng nhập lại. */
const STORAGE_KEY = AUTH_DEV ? '' : `sb-${new URL(SUPABASE_URL!).hostname.split('.')[0]}-auth-token`

/** Đọc trước khi tạo `AuthClient`: nó dọn phần sau dấu # của địa chỉ. */
const mailLink = AUTH_DEV ? null : readMailLink(location.hash)
let mailLinkBroken = mailLink !== null && 'failed' in mailLink
/** Vừa mở một link đăng nhập đã dùng hoặc hết hạn. */
export const mailLinkFailed = () => mailLinkBroken

/** Chỉ dùng phần đăng nhập của Supabase: nhẹ hơn cả bộ supabase-js. */
const auth = AUTH_DEV
  ? null
  : new AuthClient({
      url: `${SUPABASE_URL!.replace(/\/$/, '')}/auth/v1`,
      headers: { Authorization: `Bearer ${SUPABASE_KEY}`, apikey: SUPABASE_KEY! },
      storageKey: STORAGE_KEY,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: 'implicit',
    })

/** Có thể đang đăng nhập: có phiên đã lưu, hay vừa quay về từ Google hoặc link email. */
export function maySignedIn(): boolean {
  if (AUTH_DEV) return true
  if (mailLink) return true
  try {
    return localStorage.getItem(STORAGE_KEY) !== null || /access_token=|code=|error/.test(location.hash + location.search)
  } catch {
    return true
  }
}

export type SessionUser = { uid: string; defaultName: string }

const NAME_KEY = 'benden.displayName'

/** Tên trong `?name=` (chế độ thử). */
export function urlName(): string | null {
  return new URLSearchParams(location.search).get('name')?.trim().slice(0, 24) || null
}

function fromSupabase(user: User): SessionUser {
  const full = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : ''
  const fromEmail = user.email?.split('@')[0] ?? ''
  return { uid: user.id, defaultName: (full || fromEmail || 'Ẩn danh').slice(0, 24) }
}

function devUser(): SessionUser {
  const name = urlName() ?? 'Kính'
  return { uid: `dev:${name}`, defaultName: name }
}

let entering: Promise<void> | undefined

/** Đổi mã trong link lấy phiên đăng nhập, một lần cho mỗi lần mở trang. */
function enterByMail(): Promise<void> {
  return (entering ??= (async () => {
    if (!auth || !mailLink || !('tokenHash' in mailLink)) return
    // Mã dùng một lần: bỏ khỏi địa chỉ để tải lại hay chép link không mang theo.
    history.replaceState(history.state, '', location.pathname + location.search)
    const { error } = await auth.verifyOtp({ token_hash: mailLink.tokenHash, type: 'email' })
    mailLinkBroken = !!error
  })().catch(() => {
    mailLinkBroken = true
  }))
}

/** Phiên đăng nhập hiện tại; `ready` sau khi Supabase đọc xong phiên (kể cả lúc quay về từ Google hay link email). */
export function useSession(): { ready: boolean; user: SessionUser | null } {
  const [state, setState] = useState<{ ready: boolean; user: SessionUser | null }>(() =>
    // Chắc chắn chưa đăng nhập thì hiện màn đăng nhập ngay, không chờ Supabase.
    AUTH_DEV ? { ready: true, user: devUser() } : { ready: !maySignedIn(), user: null },
  )
  useEffect(() => {
    if (!auth) return
    let alive = true
    // Đang đổi mã thì chưa biết có đăng nhập hay không: đừng để màn đăng nhập nháy lên.
    let entered = false
    void enterByMail().then(() => {
      entered = true
      return auth.getSession()
    }).then(({ data }) => {
      if (alive) setState({ ready: true, user: data.session ? fromSupabase(data.session.user) : null })
    })
    const { data } = auth.onAuthStateChange((_event, session) => {
      if (alive && (entered || session)) setState({ ready: true, user: session ? fromSupabase(session.user) : null })
    })
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])
  return state
}

/** Token gửi cho máy chủ khi vào phòng; chế độ thử không có. Supabase tự làm mới token hết hạn. */
export async function getToken(): Promise<string | undefined> {
  if (!auth) return undefined
  const { data } = await auth.getSession()
  return data.session?.access_token
}

/** Tên hiển thị: tên đã sửa ở màn đầu, không có thì tên lấy từ tài khoản. Chế độ thử luôn là `?name=`. */
export function displayName(user: SessionUser): string {
  if (AUTH_DEV) return user.defaultName
  return localStorage.getItem(NAME_KEY)?.slice(0, 24) || user.defaultName
}

export function saveDisplayName(name: string) {
  localStorage.setItem(NAME_KEY, name.slice(0, 24))
}

/** Đăng nhập rồi quay về đúng địa chỉ hiện tại, giữ `?room=` (YC-26). */
export async function signInWithGoogle() {
  await auth?.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } })
}

export async function sendEmailLink(email: string) {
  if (!auth) return
  const { error } = await auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname + location.search } })
  if (error) throw error
}

export async function signOut() {
  await auth?.signOut()
}
