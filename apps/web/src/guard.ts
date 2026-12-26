/** Ấn giữ không bôi đen chữ, không bật bảng chọn; phím mở công cụ của trình duyệt không ăn (CN-25/AC-26, AC-27). Ô nhập thì vẫn như thường. */

const typing = (target: EventTarget | null) => target instanceof Element && target.closest('input, textarea') !== null

/** F12, Ctrl+Shift+I/J/C/K, Ctrl+U; máy Mac là Cmd+Option+I/J/C/K/U. */
export function opensDevTools(e: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey'>): boolean {
  if (e.key === 'F12') return true
  if (e.metaKey && e.altKey) return /^Key[IJCKU]$/.test(e.code)
  return e.ctrlKey && !e.altKey && (e.shiftKey ? /^Key[IJCK]$/.test(e.code) : e.code === 'KeyU')
}

export function guardPage() {
  const stop = (e: Event) => {
    if (!typing(e.target)) e.preventDefault()
  }
  addEventListener('contextmenu', stop)
  addEventListener('dragstart', stop)
  addEventListener('keydown', (e) => opensDevTools(e) && e.preventDefault(), { capture: true })
}
