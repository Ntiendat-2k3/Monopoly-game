import { describe, expect, it } from 'vitest'
import { newLook } from './settings'

function store() {
  const kept = new Map<string, string>()
  return {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  }
}

describe('CN-29: chọn hình', () => {
  it('CN-29/AC-03: mở ?v2 một lần thì nhớ, ?v2=0 thì về hình cũ và nhớ như vậy', () => {
    const s = store()
    expect(newLook('', s)).toBe(false)
    expect(newLook('?v2', s)).toBe(true)
    expect(newLook('?room=abc', s)).toBe(true)
    expect(newLook('?v2=0', s)).toBe(false)
    expect(newLook('?room=abc', s)).toBe(false)
  })
  it('CN-29/AC-03: trình duyệt chặn lưu thì chỉ theo link đang mở', () => {
    const blocked = {
      getItem: () => { throw new Error('chặn') },
      setItem: () => { throw new Error('chặn') },
      removeItem: () => { throw new Error('chặn') },
    }
    for (const s of [blocked, null]) {
      expect(newLook('?room=abc&v2', s)).toBe(true)
      expect(newLook('?room=abc', s)).toBe(false)
    }
  })
})
