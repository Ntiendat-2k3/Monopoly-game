import { describe, expect, it } from 'vitest'
import { chosenGraphics, chosenLook, nextGraphics } from './settings'

function store() {
  const kept = new Map<string, string>()
  return {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  }
}

describe('CN-33: chọn đồ họa', () => {
  it('CN-33/AC-07: chưa chọn, dữ liệu lạ hay chặn lưu thì đồ họa cao nhất; đã chọn thì theo đó', () => {
    const s = store()
    expect(chosenGraphics(s)).toBe(2)
    expect(chosenGraphics(null)).toBe(2)
    expect(chosenGraphics({ getItem: () => { throw new Error('chặn') } })).toBe(2)
    for (const [v, level] of [['0', 0], ['1', 1], ['2', 2], ['9', 2]] as const) {
      s.setItem('chaytui.dohoa', v)
      expect(chosenGraphics(s)).toBe(level)
    }
  })
  it('CN-33/AC-07: bấm lần lượt cao, vừa, thấp rồi về cao', () => {
    expect([nextGraphics(2), nextGraphics(1), nextGraphics(0)]).toEqual([1, 0, 2])
  })
})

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
