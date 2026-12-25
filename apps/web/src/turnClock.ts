import { useEffect, useRef, useState } from 'react'
import { CLOCK_SHOWN_MS } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { play } from './sound'

/** Không còn việc gì thì lượt tự kết thúc sau chừng này (YC-105). */
export const AUTO_END_MS = 5000

/**
 * Số giây còn lại của việc cả bàn đang chờ (CN-28); null là chưa cần hiện. Đếm theo khoảng được cho kể từ lúc nhận tin,
 * nên máy sai giờ vẫn đếm đúng; chỉ lần đầu mở trang mới phải tin mốc của máy chủ.
 */
export function useTurnClock(s: GameSnapshot | null): number | null {
  const [left, setLeft] = useState<number | null>(null)
  const seen = useRef(false)
  const deadline = s?.turnDeadline ?? 0
  const total = s?.turnMs ?? 0
  const known = !!s
  useEffect(() => {
    if (!known) return
    const first = !seen.current
    seen.current = true
    setLeft(null)
    if (!deadline) return
    const now = Date.now()
    const end = first ? Math.min(Math.max(deadline, now), now + total) : now + total
    const show = () => {
      const ms = end - Date.now()
      setLeft(ms > CLOCK_SHOWN_MS ? null : Math.max(0, Math.ceil(ms / 1000)))
    }
    show()
    const timer = setInterval(show, 250)
    return () => clearInterval(timer)
  }, [known, deadline, total])
  return left
}

/** Tới lượt mình, hay có người rủ đổi: chuông, rung, tên tab đổi (YC-104). Trả khoá của lần gọi để hiện chữ, rỗng là không. */
export function useCall(key: string, sound: boolean): string {
  const title = useRef(document.title)
  const last = useRef<string | null>(null)
  useEffect(() => {
    const before = last.current
    last.current = key
    document.title = key ? `● Tới lượt bạn | ${title.current}` : title.current
    // Vừa mở trang mà đang là lượt mình thì khỏi kêu.
    if (!key || before === null || before === key) return
    if (sound) play([{ sound: 'turn', at: 0 }], true)
    navigator.vibrate?.([90, 60, 90])
  }, [key, sound])
  useEffect(() => {
    const own = title.current
    return () => void (document.title = own)
  }, [])
  return key
}

/** Số giây còn lại tới `deadline` (giờ máy chủ), đếm lại mỗi nửa giây khi đang chờ. */
export function useSecondsLeft(deadline: number, running: boolean) {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setTick((n) => n + 1), 500)
    return () => clearInterval(timer)
  }, [running])
  // Tính theo giờ lúc vẽ: lần vẽ đầu đã đúng, bộ đếm chỉ để vẽ lại mỗi nửa giây.
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
}
