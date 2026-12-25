import { readdirSync } from 'node:fs'
import { expect } from '@playwright/test'
import type { GameSnapshot, LogEntry, LogReason } from '@benden/protocol'
import { COP, LINES, QUOTES, TAUNTS, script, shown, spoken, type Line } from '../src/lines'
import { situation, speech, utterance, voiced } from '../src/voice'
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
    thueTang: speech(state({ round: 30 }), 'a', null),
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
  expect(says.thueTang).toContain('2')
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
  expect(all).toHaveLength(4 * (lists.reduce((sum, list) => sum + list.length, 0) + 1 + TAUNTS.length) + COP.length)
  // Mỗi câu có đúng một tệp tiếng.
  const clips = Object.fromEntries([...new Set(all.map((l) => l.who))].map((who) => [who, readdirSync(new URL(`../src/assets/giong/${who}`, import.meta.url)).map((f) => f.split('.')[0]).sort()]))
  for (const who of Object.keys(clips)) expect(clips[who]).toEqual(all.filter((l) => l.who === who).map((l) => l.id).sort())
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
  await expect(voice).toContainText('Chơi từ xa')
  await voice.click()
  await expect(voice).toHaveAttribute('aria-pressed', 'false')
  await stage(a, { round: 3 })
  await expect(a.getByTestId('round')).toContainText('Vòng 3')
  await a.waitForTimeout(800)
  expect(await said()).toBe(before + 1)
})

test('CN-25/AC-20: khách ra đôi khỏi trả thuê thì chủ nhà nói, cả bàn nghe cùng một câu', () => {
  const said = new Set<string>()
  for (let seq = 1; seq <= 40; seq++) {
    const e = { ...news('spared', 'a', 'b', 0), seq }
    const line = speech(state({ turn: 'a' }), 'a', e)
    expect(line).not.toMatch(/[{}]/)
    expect(speech(state({ turn: 'a' }), 'b', e)).toBe(line)
    for (const viewer of ['a', 'b']) expect(situation(state({ turn: 'a' }), viewer, e)?.by).toBe('b')
    said.add(line)
  }
  expect(said.size).toBe(5)
  expect([...said].every((line) => line.includes('An'))).toBe(true)
  expect(situation(state(), 'a', news('rent', 'a', 'b', 70))?.by).toBeUndefined()
})

test('CN-25/AC-22: câu trêu phát ở máy người nói; chọn Chơi từ xa thì máy đó cũng nghe', async ({ browser }) => {
  const { a, b } = await openGame(browser, {})
  const heard = { a: 0, b: 0 }
  a.on('request', (r) => void (/giong\/muc\/taunt-/.test(r.url()) && heard.a++))
  b.on('request', (r) => void (/giong\/muc\/taunt-/.test(r.url()) && heard.b++))
  await b.getByTestId('tab-say').click()
  await b.getByTestId('say-0').click()
  await expect(a.getByTestId('said')).toBeVisible()
  await expect.poll(() => heard.b).toBe(1)
  await a.waitForTimeout(500)
  expect(heard.a).toBe(0)

  await a.getByTestId('tab-menu').click()
  await a.getByTestId('voice').click()
  await expect(a.getByTestId('voice')).toContainText('Chơi từ xa')
  await expect(a.getByTestId('said')).toHaveCount(0, { timeout: 6000 })
  await b.getByTestId('tab-say').click()
  await b.getByTestId('say-1').click()
  await expect.poll(() => heard.a).toBe(1)
})

test('CN-25/AC-23: ngồi cạnh nhau thì mỗi việc chỉ một máy nói', () => {
  const speakers = (mode: 'near' | 'far', s: GameSnapshot, e: LogEntry | null, tossing = false) =>
    ['a', 'b'].filter((seat) => {
      const line = utterance(s, seat, e, tossing && s.turn === seat ? { open: false } : null)
      return !!line && voiced(mode, s, seat, line)
    })
  const mine = (rest = {}) => state({ turn: 'a', turnStep: 'end', ...rest })
  expect(speakers('near', mine({ turnStep: 'roll' }), null)).toEqual(['a'])
  expect(speakers('near', mine(), news('rent', 'a', 'b', 700))).toEqual(['a'])
  expect(speakers('near', mine(), news('takeover', 'a', 'b', 400))).toEqual(['a'])
  expect(speakers('near', mine(), news('spared', 'a', 'b', 0))).toEqual(['b'])
  expect(speakers('near', mine({ turnStep: 'roll', round: 30 }), null)).toEqual(['a'])
  // Câu nhỏ, và lúc cả bàn cùng một việc: chỉ hiện chữ.
  expect(speakers('near', mine(), null)).toEqual([])
  expect(speakers('near', mine({ turnStep: 'roll' }), null, true)).toEqual([])
  expect(speakers('near', mine({ phase: 'order' }), null)).toEqual([])
  expect(speakers('near', mine({ pause: { reason: 'request' } }), null)).toEqual([])
  expect(speakers('far', mine(), news('rent', 'a', 'b', 700))).toEqual(['a', 'b'])
})
