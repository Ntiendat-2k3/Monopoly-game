import { expect } from '@playwright/test'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { COP, LINES, QUOTES, script, shown, spoken, type Line } from '../src/lines'
import { situation, speech, utterance } from '../src/voice'
import { openGame, stage, test } from './helpers'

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

test('CN-25/AC-17: câu nào cũng có câu đọc, không lẫn chỗ điền hay số', () => {
  const all = script()
  const lists = Object.values(LINES) as readonly (readonly Line[])[]
  expect(all).toHaveLength(4 * (lists.reduce((sum, list) => sum + list.length, 0) + 1) + COP.length)
  expect(new Set(all.map((l) => `${l.who}/${l.id}`)).size).toBe(all.length)
  for (const { text } of all) expect(text).not.toMatch(/[{}\d]|CR/)
  for (const list of lists)
    for (const line of list) if (/[{}]|\d/.test(shown(line))) expect(spoken(line)).not.toBe(shown(line))

  // Câu đang nói chỉ đúng câu đọc: chữ khớp mẫu của đúng câu đó, của đúng nhân vật.
  for (const seq of [1, 2, 3, 4, 5, 6]) {
    const line = utterance(state(), 'a', { ...news('rent', 'b', 'a', 70), seq })!
    const [kind, at] = line.id.split('-')
    const from = line.id === 'quote' ? QUOTES.kinh : shown((LINES[kind as 'rentIn'] as readonly Line[])[Number(at)]!)
    expect(line.who).toBe('kinh')
    expect(line.text).toBe(from.replaceAll('{ai}', 'Bình').replaceAll('{tien}', '70'))
    expect(all.some((l) => l.who === line.who && l.id === line.id)).toBe(true)
  }
})

test('CN-25/AC-18: nhân vật nói thành tiếng một lần mỗi câu, tắt giọng nói hay âm thanh thì im', async ({ browser }) => {
  const { a } = await openGame(browser, { turnStep: 'end', players: { Kinh: { position: 3 } } })
  // Ghi lại mỗi lần phát một đoạn tiếng dài hơn tiếng gõ của hiệu ứng.
  await a.evaluate(() => {
    const w = window as unknown as { said: number[] }
    w.said = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if ((this.buffer?.duration ?? 0) > 0.5) w.said.push(this.buffer!.duration)
      return start.apply(this, args)
    }
  })
  const said = () => a.evaluate(() => (window as unknown as { said: number[] }).said.length)
  const files: string[] = []
  a.on('request', (r) => {
    const file = r.resourceType() === 'fetch' && /giong\/([\w-]+\/[a-zA-Z]+)-\d/.exec(r.url())
    if (file) files.push(file[1]!)
  })
  await a.getByTestId('tab-menu').click()
  const voice = a.getByTestId('voice')
  await expect(voice).toHaveAttribute('aria-pressed', 'true')
  await a.getByTestId('sound').click()
  await expect(voice).toHaveAttribute('aria-pressed', 'false')
  await expect(voice).toBeDisabled()
  await a.getByTestId('sound').click()
  await expect(voice).toHaveAttribute('aria-pressed', 'true')

  const before = await said()
  await stage(a, { turnStep: 'roll', round: 2 })
  await expect.poll(said).toBe(before + 1)
  expect(files.at(-1)).toBe('kinh/roll')
  // Việc khác đổi mà câu vẫn thế thì không nói lại.
  await stage(a, { players: { Muc: { credits: 1500 } } })
  await expect(a.getByTestId('player').filter({ hasText: '1.500' })).toHaveCount(1)
  expect(await said()).toBe(before + 1)

  await voice.click()
  await expect(voice).toHaveAttribute('aria-pressed', 'false')
  await stage(a, { round: 3 })
  await expect(a.getByTestId('round')).toContainText('Vòng 3')
  await a.waitForTimeout(800)
  expect(await said()).toBe(before + 1)
})
