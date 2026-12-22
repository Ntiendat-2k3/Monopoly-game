import { Component, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type SceneType from './board/Scene'
import type { SceneProps } from './board/Scene'
import { countContextLoss, markBoardReady } from './perf'

type SceneComponent = typeof SceneType

let loading: Promise<SceneComponent> | null = null
/** Tải gói 3D (three, bàn, mô hình); gọi nhiều lần chỉ tải một lần. */
export function loadScene(): Promise<SceneComponent> {
  return (loading ??= import('./board/Scene').then((m) => m.default))
}

/** Trình duyệt không trả ngữ cảnh WebGL sau chừng này thì dựng khung vẽ mới (spec CN-17 mục 6). */
const RESTORE_MS = 2000
/** Mất quá chừng này lần trong một phút thì thôi dựng lại. */
const MAX_LOSSES = 3
const LOSS_WINDOW_MS = 60_000

type Status = 'loading' | 'ready' | 'lost' | 'failed'

const NOTICE: Record<Exclude<Status, 'ready'>, string> = {
  loading: 'Đang tải bàn…',
  lost: 'Đang dựng lại bàn…',
  failed: 'Không vẽ được bàn 3D. Ván vẫn chơi được bằng bảng này.',
}

/** Lỗi trong phần 3D chỉ mất bàn, không mất trang (BR-12). */
class Catch extends Component<{ onError: () => void; children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.broken ? null : this.props.children
  }
}

/** Chỗ của bàn 3D: tải ngầm, dựng lại khi mất ngữ cảnh WebGL; không bao giờ chặn bảng bên cạnh (CN-17). */
export function BoardFrame(props: SceneProps) {
  const [Scene, setScene] = useState<ComponentType<Parameters<SceneComponent>[0]> | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  /** Đổi số là gỡ khung vẽ cũ, dựng khung mới. */
  const [build, setBuild] = useState(0)
  const losses = useRef<number[]>([])
  const waiting = useRef<() => void>(() => {})

  const fail = useCallback(() => setStatus('failed'), [])
  useEffect(() => {
    let alive = true
    loadScene().then(
      (scene) => alive && setScene(() => scene),
      () => alive && fail(),
    )
    return () => {
      alive = false
      waiting.current()
    }
  }, [fail])

  const ready = useCallback(() => {
    markBoardReady()
    setStatus('ready')
  }, [])
  const restored = useCallback(() => {
    waiting.current()
    setStatus('ready')
  }, [])
  const lost = useCallback(() => {
    countContextLoss()
    setStatus('lost')
    const now = performance.now()
    losses.current = [...losses.current.filter((t) => now - t < LOSS_WINDOW_MS), now]
    const rebuild = () => {
      // Tab ẩn thì khung mới cũng dễ bị lấy lại: chờ người chơi mở tab.
      if (document.hidden) return document.addEventListener('visibilitychange', rebuild, { once: true })
      if (losses.current.length > MAX_LOSSES) setStatus('failed')
      else setBuild((n) => n + 1)
    }
    const timer = setTimeout(rebuild, RESTORE_MS)
    waiting.current = () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', rebuild)
    }
  }, [])

  return (
    <>
      {Scene && status !== 'failed' && (
        <Catch onError={fail}>
          <Scene key={build} {...props} onReady={ready} onLost={lost} onRestored={restored} onFail={fail} />
        </Catch>
      )}
      {status !== 'ready' && (
        <div className="board-notice" data-testid="board-notice">
          <p>{NOTICE[status]}</p>
          {status === 'failed' && <button onClick={() => location.reload()}>Thử lại</button>}
        </div>
      )}
    </>
  )
}
