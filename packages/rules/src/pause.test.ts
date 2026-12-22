import { describe, expect, it } from 'vitest'
import { canRemove, pauseAfter, voteResult } from './pause'

describe('CN-12 tạm dừng', () => {
  it('CN-12/AC-01: vắng thì tạm dừng, đủ mặt thì chạy tiếp, đã lưu thì giữ nguyên', () => {
    expect(pauseAfter('', ['s2'])).toBe('absent')
    expect(pauseAfter('absent', [])).toBe('')
    expect(pauseAfter('absent', ['s3'])).toBe('absent')
    expect(pauseAfter('saved', [])).toBe('saved')
    expect(pauseAfter('saved', ['s2'])).toBe('saved')
  })

  it('CN-12/AC-02: phiếu đủ khi mọi người đang kết nối đồng ý', () => {
    expect(voteResult(['a'], ['a', 'b'])).toBe('open')
    expect(voteResult(['a', 'b'], ['a', 'b'])).toBe('passed')
    expect(voteResult(['a', 'b'], ['a'])).toBe('passed')
    expect(voteResult(['a'], [])).toBe('cancelled')
  })

  it('CN-12/AC-15: chỉ cho rời ván người đã vắng quá hạn', () => {
    expect(canRemove({ absent: true, bankrupt: false })).toEqual({ ok: true })
    expect(canRemove({ absent: false, bankrupt: false })).toEqual({ ok: false, reason: 'not-absent' })
    expect(canRemove({ absent: false, bankrupt: true })).toEqual({ ok: false, reason: 'bankrupt' })
  })
})
