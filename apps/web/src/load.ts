import type SceneType from './board/Scene'
import type GameType from './Game'
import { currentLook, type LookName } from './settings'

/** Các gói tải sau màn đầu (CN-17). Gọi nhiều lần chỉ tải một lần; lỗi thì lần gọi sau tải lại. */
export type SceneComponent = typeof SceneType
export type GameComponent = typeof GameType

function once<T>(load: () => Promise<T>): () => Promise<T> {
  let loading: Promise<T> | null = null
  return () =>
    (loading ??= load().catch((err: unknown) => {
      loading = null
      throw err
    }))
}

// Đọc ngay lúc mở trang: vào phòng là địa chỉ đổi, mất `?v2`.
currentLook()

/** Nhường luồng chính cho cú chạm đang chờ. */
const pause = () => new Promise<void>((resolve) => setTimeout(resolve))

export const loadGame = once<GameComponent>(() => import('./Game').then((m) => m.default))
export const loadSdk = once(() => import('@colyseus/sdk'))
/** Phần 3D: chạy three trước, nghỉ một nhịp rồi mới tới cảnh, để không gộp thành một lần đứng hình dài. */
const loadOld = once<SceneComponent>(async () => {
  await import('three')
  await pause()
  return (await import('./board/Scene')).default
})
const loadNew = once<SceneComponent>(async () => {
  await import('three')
  await pause()
  try {
    const { prepare, default: Scene } = await import('./board-v2/Scene')
    await prepare()
    return Scene
  } catch (err) {
    // Hình mới tải lỗi thì chơi bằng hình cũ, không báo lỗi (CN-29/AC-05).
    console.warn('Không tải được hình mới', err)
    return loadOld()
  }
})
export const loadScene = (look: LookName = currentLook()) => (look === 'v2' ? loadNew() : loadOld())

/** Tải ngầm các gói còn lại, chỉ khi ảnh và chữ của màn đang xem đã xong và máy đang rảnh. */
export function warmUp() {
  const start = async () => {
    await loadGame()
    await loadSdk()
    await loadScene()
  }
  const idle = () => {
    const run = () => void start().catch(() => {})
    // Safari chưa có requestIdleCallback.
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 })
    else setTimeout(run, 300)
  }
  if (document.readyState === 'complete') idle()
  else window.addEventListener('load', idle, { once: true })
}
