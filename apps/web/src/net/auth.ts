import { useEffect, useState } from 'react'
import { createClient, type User } from '@supabase/supabase-js'

const SUPABASE_URL: string | undefined = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** Chưa đặt Supabase: chế độ thử, tài khoản lấy từ `?name=` (BR-CN11-06). */
export const AUTH_DEV = !SUPABASE_URL || !SUPABASE_KEY

const supabase = AUTH_DEV ? null : createClient(SUPABASE_URL!, SUPABASE_KEY!)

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

/** Phiên đăng nhập hiện tại; `ready` sau khi Supabase đọc xong phiên (kể cả lúc quay về từ Google hay link email). */
export function useSession(): { ready: boolean; user: SessionUser | null } {
  const [state, setState] = useState<{ ready: boolean; user: SessionUser | null }>(() =>
    AUTH_DEV ? { ready: true, user: devUser() } : { ready: false, user: null },
  )
  useEffect(() => {
    if (!supabase) return
    let alive = true
    void supabase.auth.getSession().then(({ data }) => {
      if (alive) setState({ ready: true, user: data.session ? fromSupabase(data.session.user) : null })
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setState({ ready: true, user: session ? fromSupabase(session.user) : null })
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
  if (!supabase) return undefined
  const { data } = await supabase.auth.getSession()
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
  await supabase?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } })
}

export async function sendEmailLink(email: string) {
  if (!supabase) return
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href } })
  if (error) throw error
}

export async function signOut() {
  await supabase?.auth.signOut()
}
