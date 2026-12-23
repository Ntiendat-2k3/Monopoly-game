import { useState } from 'react'

/** Giữ đối tượng cũ khi nội dung (so bằng JSON) không đổi, để phần dùng nó khỏi dựng lại. */
export function useSame<T>(value: T): T {
  const [kept, setKept] = useState(value)
  if (kept === value || JSON.stringify(kept) === JSON.stringify(value)) return kept
  setKept(value)
  return value
}
