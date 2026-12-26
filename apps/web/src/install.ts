import { useSyncExternalStore } from 'react'

/** Lời mời cài của Chrome, Edge; kiểu này chưa có trong thư viện DOM của TypeScript. */
type InstallPrompt = Event & { prompt: () => Promise<unknown> }

/** Cài bằng cách nào: `ask` là bấm một cái trình duyệt hỏi luôn, `guide` là iPhone, chỉ tự thêm từ nút Chia sẻ được. */
export type InstallWay = 'ask' | 'guide' | null

export const isApple = ({ userAgent, maxTouchPoints }: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>) =>
  // iPad tự xưng là máy Mac, nhưng máy Mac không có màn hình cảm ứng.
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)

export function installWay(at: { installed: boolean; asked: boolean; apple: boolean }): InstallWay {
  if (at.installed) return null
  if (at.asked) return 'ask'
  return at.apple ? 'guide' : null
}

let invite: InstallPrompt | null = null
let installed = false
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((tell) => tell())

/** Trình duyệt mời đúng một lần, sớm hơn lúc màn đầu dựng xong: phải nghe từ lúc trang chạy (CN-25/AC-28). */
export function watchInstall() {
  installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  addEventListener('beforeinstallprompt', (e) => {
    // Giữ lại để hỏi khi người chơi bấm nút, không để trình duyệt tự bật thanh mời.
    e.preventDefault()
    invite = e as InstallPrompt
    changed()
  })
  addEventListener('appinstalled', () => {
    installed = true
    invite = null
    changed()
  })
}

export const useInstallWay = () =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell)
      return () => listeners.delete(tell)
    },
    () => installWay({ installed, asked: invite !== null, apple: isApple(navigator) }),
  )

/** Mở bảng hỏi của trình duyệt. Mỗi lời mời dùng được một lần; từ chối thì nút ẩn tới khi trình duyệt mời lại. */
export function askInstall() {
  const asking = invite
  invite = null
  changed()
  void asking?.prompt().catch(() => {})
}
