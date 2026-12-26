import { expect, it } from 'vitest'
import { opensDevTools } from './guard'

const press = (key: string, code: string, hold = '') => ({ key, code, ctrlKey: hold.includes('c'), shiftKey: hold.includes('s'), altKey: hold.includes('a'), metaKey: hold.includes('m') })

it('CN-25/AC-27: phím mở công cụ của trình duyệt bị chặn, phím sao chép, dán, tải lại thì không', () => {
  for (const e of [press('F12', 'F12'), press('I', 'KeyI', 'cs'), press('J', 'KeyJ', 'cs'), press('C', 'KeyC', 'cs'), press('u', 'KeyU', 'c'), press('ˆ', 'KeyI', 'ma')]) expect(opensDevTools(e), e.code).toBe(true)
  for (const e of [press('c', 'KeyC', 'c'), press('v', 'KeyV', 'c'), press('a', 'KeyA', 'c'), press('r', 'KeyR', 'c'), press('R', 'KeyR', 'cs'), press('F5', 'F5'), press('F11', 'F11'), press('i', 'KeyI')]) expect(opensDevTools(e), e.code).toBe(false)
})
