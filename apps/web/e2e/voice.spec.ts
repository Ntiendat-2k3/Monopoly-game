import { expect, test } from '@playwright/test'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { situation, speech } from '../src/voice'

const seat = (name: string, character: string) => ({ name, character, position: 7, credits: 900, cards: [], bankrupt: false, signalLost: false })
/** Trạng thái gọn: chỉ các trường mà lời nhân vật đọc. */
function state(rest: Record<string, unknown> = {}): GameSnapshot {
  return {
    phase: 'playing',
    turn: 'b',
    turnStep: 'roll',
    round: 4,
    winner: '',
    order: ['a', 'b'],
    owners: {},
    pause: { reason: '' },
    debt: { debtor: '', creditor: '' },
    trade: { id: '' },
    levels: {},
    players: { a: seat('An', 'kinh'), b: seat('Bình', 'muc') },
    ...rest,
  } as unknown as GameSnapshot
}
const news = (reason: LogReason, from: string, to: string, amount: number): LogEntry => ({ seq: 9, reason, from, to, amount, tile: 7 })

test('CN-25/AC-05: mỗi việc có lời riêng, đúng tên và số tiền, không đổi giữa hai lần vẽ', () => {
  const says = {
    thu: speech(state(), 'a', news('rent', 'b', 'a', 700)),
    tra: speech(state(), 'a', news('rent', 'a', 'b', 700)),
    mua: speech(state(), 'a', news('buy', 'a', '', 120)),
    muaLai: speech(state(), 'a', news('takeover', 'a', 'b', 400)),
    biMuaLai: speech(state(), 'a', news('takeover', 'b', 'a', 400)),
    khachSan: speech(state({ levels: { 8: 5 } }), 'a', { ...news('build', 'a', '', 50), tile: 8 }),
    thueTang: speech(state({ round: 20 }), 'a', null),
    hoiCho: speech(state(), 'a', { ...news('festival', 'a', '', 0), tile: 8 }),
    luot: speech(state({ turn: 'a' }), 'a', null),
    no: speech(state({ turn: 'a', turnStep: 'debt', debt: { debtor: 'a', creditor: 'b' } }), 'a', null),
    cho: speech(state(), 'a', null),
  }
  expect(new Set(Object.values(says)).size).toBe(11)
  for (const text of Object.values(says)) {
    expect(text).not.toBe('')
    expect(text).not.toMatch(/[{}]/)
  }
  for (const text of [says.thu, says.tra]) {
    expect(text).toContain('700 CR')
    expect(text).toContain('Bình')
  }
  expect(says.biMuaLai).toContain('400 CR')
  for (const text of [says.khachSan, says.hoiCho]) expect(text).toContain('Chợ Trả Giá')
  expect(says.thueTang).toContain('1,5')
  expect(speech(state(), 'a', news('rent', 'b', 'a', 700))).toBe(says.thu)
})

test('CN-25/AC-05: việc của người khác thì không nói hộ; đang nợ thì nói chuyện nợ trước', () => {
  expect(situation(state(), 'a', news('buy', 'b', '', 120))?.kind).toBe('wait')
  expect(situation(state({ debt: { debtor: 'a', creditor: 'b' } }), 'a', news('rent', 'a', 'b', 700))?.kind).toBe('debt')
  // Đang chọn mua hay xây thì thẻ đã nói đủ.
  for (const turnStep of ['buy', 'build', 'takeover', 'festival']) expect(situation(state({ turn: 'a', turnStep }), 'a', null)).toBeNull()
})
