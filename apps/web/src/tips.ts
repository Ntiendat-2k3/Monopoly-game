const KEY = 'benden.tips'

/** Các mẹo đã xem trên máy này. Không đọc được bộ nhớ thì coi như xem hết, khỏi nhắc mãi. */
export function readTips(): string[] {
  try {
    return (localStorage.getItem(KEY) ?? '').split(',').filter(Boolean)
  } catch {
    return ['all']
  }
}

/** Ghi thêm một mẹo đã xem. Luôn đọc lại trước khi ghi: tab khác có thể vừa ghi mẹo của nó. */
export function markTip(id: string): void {
  const seen = readTips()
  if (seen.includes(id)) return
  try {
    localStorage.setItem(KEY, [...seen, id].join(','))
  } catch {
    // Không lưu được thì lần mở sau hiện lại.
  }
}
