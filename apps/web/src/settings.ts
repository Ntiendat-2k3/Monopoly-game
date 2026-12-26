import { useEffect, useState } from 'react'
import type { Quality } from './board/look'

const MOTION_KEY = 'benden.reduceMotion'
const AUTO_END_KEY = 'benden.autoEnd'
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

export type LookName = 'v1' | 'v2'
const LOOK_KEY = 'chaytui.v2'

/**
 * Bộ hình của máy này (YC-122): mặc định là hình mới, đã chọn hình cũ thì nhớ. Link `?v2=0` hay `?v2` cũng chọn hộ và nhớ.
 * `store` là null khi trình duyệt chặn lưu.
 */
export function chosenLook(search: string, store: Pick<Storage, 'getItem' | 'setItem'> | null): LookName {
  const asked = new URLSearchParams(search).get('v2')
  try {
    if (asked === null) return store?.getItem(LOOK_KEY) === '0' ? 'v1' : 'v2'
    store?.setItem(LOOK_KEY, asked === '0' ? '0' : '1')
  } catch {
    // Không đọc, không lưu được thì chỉ theo link đang mở.
  }
  return asked === '0' ? 'v1' : 'v2'
}

function storage(): Storage | null {
  try {
    return localStorage
  } catch {
    return null
  }
}

let look: LookName | null = null
/** Gọi lần đầu lúc mở trang: vào phòng là địa chỉ đổi, mất `?v2`. */
export function currentLook(): LookName {
  if (!look) paint((look = chosenLook(location.search, storage())))
  return look
}
/** Màu nút theo bộ hình (index.css). */
const paint = (name: LookName) => {
  document.documentElement.dataset.look = name
}

/** Hình mới hay hình cũ, đổi được giữa ván. */
export function useLook(): [LookName, (name: LookName) => void] {
  const [name, setName] = useState(currentLook)
  const choose = (next: LookName) => {
    look = next
    paint(next)
    setName(next)
    try {
      localStorage.setItem(LOOK_KEY, next === 'v2' ? '1' : '0')
    } catch {
      // Không lưu được thì chỉ giữ trong lần mở trang này.
    }
  }
  return [name, choose]
}

const GRAPHICS_KEY = 'chaytui.dohoa'
/** Mức đồ họa của máy này (YC-156): mặc định cao nhất, game không tự hạ. */
export function chosenGraphics(store: Pick<Storage, 'getItem'> | null): Quality {
  try {
    const v = store?.getItem(GRAPHICS_KEY)
    return v === '0' ? 0 : v === '1' ? 1 : 2
  } catch {
    return 2
  }
}
/** Cao, vừa, thấp, rồi quay lại cao. */
export const nextGraphics = (now: Quality): Quality => (now === 2 ? 1 : now === 1 ? 0 : 2)

export function useGraphics(): [Quality, () => void] {
  const [level, setLevel] = useState(() => chosenGraphics(storage()))
  const next = () => {
    const value = nextGraphics(level)
    setLevel(value)
    try {
      localStorage.setItem(GRAPHICS_KEY, String(value))
    } catch {
      // Không lưu được thì chỉ giữ trong lần mở trang này.
    }
  }
  return [level, next]
}

/** Âm thanh (YC-38): mặc định bật. */
export function useSound(): [boolean, (value: boolean) => void] {
  const [chosen, choose] = useSaved(SOUND_KEY)
  return [chosen ?? true, choose]
}

/** Giọng nói (YC-92, YC-115): `near` là ngồi cạnh nhau, `far` là chơi từ xa. */
export type VoiceMode = 'near' | 'far' | 'off'
const NEXT_VOICE = { near: 'far', far: 'off', off: 'near' } as const

/** Mặc định ngồi cạnh nhau, để cả bàn không cùng lên tiếng. Gọi hàm thứ hai thì sang chế độ kế. */
export function useVoice(): [VoiceMode, () => void] {
  const [mode, setMode] = useState<VoiceMode>(() => {
    try {
      const v = localStorage.getItem(VOICE_KEY)
      return v === 'far' || v === 'off' ? v : 'near'
    } catch {
      return 'near'
    }
  })
  const next = () => {
    const value = NEXT_VOICE[mode]
    setMode(value)
    try {
      localStorage.setItem(VOICE_KEY, value)
    } catch {
      // Không lưu được thì chỉ giữ trong lần mở trang này.
    }
  }
  return [mode, next]
}

/** Tự kết thúc lượt khi không còn việc gì (YC-105): mặc định bật. */
export function useAutoEnd(): [boolean, (value: boolean) => void] {
  const [chosen, choose] = useSaved(AUTO_END_KEY)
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
      // Điện thoại nằm ngang: đủ lớn để ngón tay bấm trúng (CN-28/AC-15).
      const k = tall ? clamp(Math.min(w / 390, h / 740), 0.8, 1.5) : clamp(Math.min(w / 1440, h / 900), h < 480 ? 0.78 : 0.68, 1.4)
      document.documentElement.style.setProperty('--k', k.toFixed(3))
      setPortrait(tall)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return portrait
}
