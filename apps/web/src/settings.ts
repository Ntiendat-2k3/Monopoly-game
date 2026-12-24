import { useEffect, useState } from 'react'

const MOTION_KEY = 'benden.reduceMotion'
const SOUND_KEY = 'benden.sound'
const VOICE_KEY = 'benden.voice'
const QUERY = '(prefers-reduced-motion: reduce)'

/** Lựa chọn đã nhớ trên máy này; chưa chọn (hay trình duyệt chặn lưu) là null. */
function saved(key: string): boolean | null {
  try {
    const v = localStorage.getItem(key)
    return v === null ? null : v === '1'
  } catch {
    return null
  }
}

function useSaved(key: string): [boolean | null, (value: boolean) => void] {
  const [chosen, setChosen] = useState(() => saved(key))
  const choose = (value: boolean) => {
    setChosen(value)
    try {
      localStorage.setItem(key, value ? '1' : '0')
    } catch {
      // Không lưu được thì chỉ giữ trong lần mở trang này.
    }
  }
  return [chosen, choose]
}

/** Giảm chuyển động (YC-31): theo lựa chọn đã nhớ, chưa chọn thì theo hệ điều hành. */
export function useReduceMotion(): [boolean, (value: boolean) => void] {
  const [chosen, choose] = useSaved(MOTION_KEY)
  const [system, setSystem] = useState(() => matchMedia(QUERY).matches)
  useEffect(() => {
    const media = matchMedia(QUERY)
    const update = () => setSystem(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return [chosen ?? system, choose]
}

/** Âm thanh (YC-38): mặc định bật. */
export function useSound(): [boolean, (value: boolean) => void] {
  const [chosen, choose] = useSaved(SOUND_KEY)
  return [chosen ?? true, choose]
}

/** Giọng nói (YC-92): mặc định bật. */
export function useVoice(): [boolean, (value: boolean) => void] {
  const [chosen, choose] = useSaved(VOICE_KEY)
  return [chosen ?? true, choose]
}

const PORTRAIT = '(orientation: portrait)'
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

/**
 * Khổ màn hình (CN-25): trả true khi màn dọc. Đặt `--k`, tỷ lệ phóng của giao diện so với bản mẫu
 * (dọc 390 × 844, ngang 1440 × 900), để mọi cỡ máy giữ đúng bố cục.
 */
export function useScreen(): boolean {
  const [portrait, setPortrait] = useState(() => matchMedia(PORTRAIT).matches)
  useEffect(() => {
    const update = () => {
      const tall = matchMedia(PORTRAIT).matches
      const { innerWidth: w, innerHeight: h } = window
      // Điện thoại nằm ngang: thà chật còn hơn chữ quá nhỏ.
      const k = tall ? clamp(Math.min(w / 390, h / 740), 0.8, 1.5) : clamp(Math.min(w / 1440, h / 900), h < 480 ? 0.62 : 0.68, 1.4)
      document.documentElement.style.setProperty('--k', k.toFixed(3))
      setPortrait(tall)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return portrait
}
