/** Số đo tải và khung hình trên chính máy đang mở (YC-43); chỉ người đo chép ra, không gửi đi đâu (BR-CN17-03). */

/** Mở trang với `?do=1` thì hiện bảng đo. */
export const METER_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).get('do') === '1'

const loaded = { interactiveMs: 0, interactiveBytes: 0, boardMs: 0, contextLosses: 0 }

function transferred(): number {
  const list = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] as PerformanceResourceTiming[]
  return list.reduce((sum, e) => sum + e.transferSize, 0)
}

/** Lần đầu trên trang có nút bấm được: màn đăng nhập, màn đầu, hoặc phòng. */
export function markInteractive() {
  if (loaded.interactiveMs) return
  loaded.interactiveMs = performance.now()
  loaded.interactiveBytes = transferred()
}

export function markBoardReady() {
  loaded.boardMs ||= performance.now()
}

export function countContextLoss() {
  loaded.contextLosses++
}

export type FrameStats = { fps: number; p95: number }

/** FPS trung bình và thời gian khung p95 (ms) từ các khoảng cách giữa hai khung. */
export function frameStats(deltas: readonly number[]): FrameStats {
  if (deltas.length === 0) return { fps: 0, p95: 0 }
  const total = deltas.reduce((a, b) => a + b, 0)
  const sorted = [...deltas].sort((a, b) => a - b)
  return { fps: (deltas.length * 1000) / total, p95: sorted[Math.ceil(sorted.length * 0.95) - 1]! }
}

export type Measured = {
  seconds: number
  all: FrameStats
  /** Phút đầu và phút cuối, chỉ khi đo từ hai phút: thấy máy nóng lên */
  first: FrameStats | null
  last: FrameStats | null
  calls: number
  triangles: number
  geometries: number
  textures: number
  dpr: number
  quality: number
}

const round = (n: number, digits = 0) => n.toFixed(digits).replace('.', ',')
const kb = (bytes: number) => `${round(bytes / 1024)} KB`
const frames = (s: FrameStats) => `${round(s.fps, 1)} FPS, p95 ${round(s.p95, 1)} ms`

/** Bản chữ của số đo, để đọc trên màn hình và để chép. */
export function report(m: Measured, buildings: number): string {
  const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
  return [
    `Bấm được sau: ${round(loaded.interactiveMs)} ms`,
    `Tải tới lúc bấm được: ${kb(loaded.interactiveBytes)}`,
    `Bàn hiện sau: ${round(loaded.boardMs)} ms`,
    `Tải tới giờ: ${kb(transferred())}`,
    `Khung hình (${round(m.seconds)} giây): ${frames(m.all)}`,
    ...(m.first && m.last ? [`Phút đầu: ${frames(m.first)}`, `Phút cuối: ${frames(m.last)}`] : []),
    `Lệnh vẽ: ${m.calls} · tam giác: ${m.triangles}`,
    `Bộ nhớ: ${heap ? `${round(heap / 1024 / 1024)} MB JS` : 'trình duyệt không cho đọc'} · ${m.geometries} hình khối, ${m.textures} ảnh`,
    `Mất ngữ cảnh WebGL: ${loaded.contextLosses} lần`,
    `Công trình trên bàn: ${buildings}`,
    `Màn hình: ${innerWidth} × ${innerHeight}, vẽ ở ${round(m.dpr, 2)}, mức hình ${String(m.quality).replace('.', ',')}`,
    `Máy: ${navigator.userAgent}`,
  ].join('\n')
}
