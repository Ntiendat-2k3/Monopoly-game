import { describe, expect, it } from 'vitest'
import { chosenLook } from './settings'

function store() {
  const kept = new Map<string, string>()
  return {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  }
}

describe('CN-33: chọn hình', () => {
  it('CN-33/AC-01: chưa chọn gì thì hình mới', () => {
    expect(chosenLook('', store())).toBe('v2')
    expect(chosenLook('?room=abc', null)).toBe('v2')
  })
  it('CN-29/AC-03, CN-33/AC-01: mở ?v2=0 thì hình cũ và nhớ, mở ?v2 thì về hình mới và nhớ', () => {
    const s = store()
    expect(chosenLook('?v2=0', s)).toBe('v1')
    expect(chosenLook('?room=abc', s)).toBe('v1')
    expect(chosenLook('?v2', s)).toBe('v2')
    expect(chosenLook('?room=abc', s)).toBe('v2')
  })
  it('CN-33/AC-01: trình duyệt chặn lưu thì chỉ theo link đang mở', () => {
    const blocked = {
      getItem: () => { throw new Error('chặn') },
      setItem: () => { throw new Error('chặn') },
    }
    for (const s of [blocked, null]) {
      expect(chosenLook('?room=abc&v2=0', s)).toBe('v1')
      expect(chosenLook('?room=abc', s)).toBe('v2')
    }
  })
})
