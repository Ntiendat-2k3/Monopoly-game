import { afterEach, expect, it, vi } from 'vitest'
import { markTip, readTips } from './tips'

afterEach(() => vi.unstubAllGlobals())

function storage(first = '') {
  const kept = new Map([['benden.tips', first]])
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) })
  return kept
}

it('CN-33/AC-08: đã nhắc máy chậm một lần thì tab khác ghi mẹo của nó cũng không làm nhắc lại', () => {
  const kept = storage('roll')
  markTip('slow')
  expect(readTips()).toContain('slow')
  // Tab khác mở từ trước, giờ mới xem xong mẹo mua đất.
  markTip('buy')
  markTip('buy')
  expect(kept.get('benden.tips')).toBe('roll,slow,buy')
})

it('CN-33/AC-08: trình duyệt chặn bộ nhớ thì không nhắc gì', () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('chặn') }, setItem: () => { throw new Error('chặn') } })
  expect(() => markTip('slow')).not.toThrow()
  expect(readTips()).toEqual(['all'])
})
