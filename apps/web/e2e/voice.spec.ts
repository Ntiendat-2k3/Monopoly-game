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
    auction: { id: '' },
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
    luot: speech(state({ turn: 'a' }), 'a', null),
    no: speech(state({ turn: 'a', turnStep: 'debt', debt: { debtor: 'a', creditor: 'b' } }), 'a', null),
    cho: speech(state(), 'a', null),
  }
  expect(new Set(Object.values(says)).size).toBe(6)
  for (const text of Object.values(says)) {
    expect(text).not.toBe('')
    expect(text).not.toMatch(/[{}]/)
  }
  for (const text of [says.thu, says.tra]) {
    expect(text).toContain('700 CR')
    expect(text).toContain('Bình')
  }
  expect(speech(state(), 'a', news('rent', 'b', 'a', 700))).toBe(says.thu)
})

test('CN-25/AC-05: việc của người khác thì không nói hộ; đang nợ thì nói chuyện nợ trước', () => {
  expect(situation(state(), 'a', news('buy', 'b', '', 120))?.kind).toBe('wait')
  expect(situation(state({ debt: { debtor: 'a', creditor: 'b' } }), 'a', news('rent', 'a', 'b', 700))?.kind).toBe('debt')
  // Người kia giữ hai lô còn lại của khu thì nhắc mua để chặn.
  const lots = { '5': 'b', '8': 'b' }
  expect(situation(state({ turn: 'a', turnStep: 'buy', owners: lots }), 'a', null)).toMatchObject({ kind: 'buyBlock', who: 'b' })
})
