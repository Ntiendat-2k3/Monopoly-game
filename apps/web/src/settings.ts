import { useEffect, useState } from 'react'

const MOTION_KEY = 'benden.reduceMotion'
const SOUND_KEY = 'benden.sound'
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
