import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CommandResult, GameSnapshot } from '@benden/protocol'
import { GameRoom } from './GameRoom'
import { createVerifier } from './auth'
import { CARDS, bankLimit, rentOf, takeOverPrice, type Deck } from '@benden/rules'
import { stateFromSnapshot, type SaveData } from './save'
import { newPlayer } from './lobby'
import { LoanState, type AfterDebt, type GameState } from './state'
import { MemoryStore } from './store'

/**
 * Phòng thật, hai người Kính (K) và Mực (M) đang chơi, dựng thẳng tình huống rồi gửi lệnh qua `messages`.
 * Không mở cổng mạng: phần kết nối do e2e kiểm.
 */
type Inner = {
  state: GameState
  queue: Promise<void>
  decks: { henXui: Deck; troiOi: Deck }
  afterDebt: AfterDebt | null
  accounts: Map<string, string>
  seats: Map<string, string>
  messages: Record<string, (client: unknown, payload: unknown) => void>
  clock: { tick(): void }
}
type Setup = {
  /** Mã ô → chủ. */
  owners?: Record<number, 'K' | 'M'>
  levels?: Record<number, number>
  K?: Partial<{ credits: number; position: number; doubles: number; signalLost: boolean; signalTries: number; cards: string[]; bankrupt: boolean }>
  M?: Setup['K']
  turn?: 'K' | 'M'
  step?: string
}
type Saved = { commandId: string; save: SaveData }

let saved: Saved[]
beforeEach(() => {
  saved = []
  const store = new MemoryStore()
  store.saveCommand = async (...args: unknown[]) => {
    saved.push({ commandId: args[1] as string, save: structuredClone(args[4]) as SaveData })
    return { saved: true }
  }
  GameRoom.store = store
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function open(phase = 'playing') {
  const game = new GameRoom()
  const room = game as unknown as Inner
  const { state } = room
  for (const [id, name] of [['K', 'Kinh'], ['M', 'Muc']] as const) {
    state.players.set(id, newPlayer({ name, character: '', connected: true }))
    state.players.get(id)!.credits = 2000
    room.accounts.set(id, `dev:${name}`)
  }
  state.order.push('K', 'M')
  state.phase = phase
  state.turn = 'K'
  state.turnStep = 'roll'
  state.round = 1
  // Trộm chạy là ngẫu nhiên: bài nào cần thì tự gọi hắn tới (CN-38).
  state.thief.back = 9999
  return { game, room, state }
}

function table(s: Setup = {}) {
  const { game, room, state } = open()
  for (const id of ['K', 'M'] as const) {
    const { cards = [], ...rest } = s[id] ?? {}
    Object.assign(state.players.get(id)!, rest)
    state.players.get(id)!.cards.push(...cards)
  }
  for (const [t, o] of Object.entries(s.owners ?? {})) state.owners.set(t, o)
  for (const [t, l] of Object.entries(s.levels ?? {})) state.levels.set(t, l)
  state.turn = s.turn ?? 'K'
  state.turnStep = s.step ?? 'roll'
  return { game, room, state, send: sender(room), K: state.players.get('K')!, M: state.players.get('M')! }
}

let nextId = 0
const sender =
  (room: Inner) =>
  async (who: 'K' | 'M', type: string, extra: object = {}): Promise<CommandResult> => {
    let reply: CommandResult | undefined
    const client = { sessionId: who, send: (_: string, r: CommandResult) => (reply = r) }
    room.messages[type]!(client, { type, gameId: 'g', commandId: `c${++nextId}`, stateVersion: room.state.stateVersion, ...extra })
    await room.queue
    return reply!
  }

/** Lần tung kế tiếp ra đúng hai mặt này. */
function dice(a: number, b: number) {
  vi.spyOn(GameRoom, 'random').mockReturnValueOnce((a - 0.5) / 6).mockReturnValueOnce((b - 0.5) / 6)
}

const refused = (reason: string) => expect.objectContaining({ ok: false, reason })
const ok = expect.objectContaining({ ok: true })
const side = (tiles: number[] = [], credits = 0, cards: string[] = []) => ({ tiles, credits, cards })
const sale = (tile: number, levels: number, land = false) => ({ tile, levels, land })
/** Mực đủ Đỉnh Xã Hội, đất trống: đứng ô 39 trả 100. */
const topM = { 37: 'M', 39: 'M' } as const

// ---------- CN-02 lượt ----------

it('CN-02/AC-14: người tới lượt mất kết nối thì người khác vẫn không tung thay, bước giữ nguyên', async () => {
  const t = table({ turn: 'M', step: 'buy', M: { position: 39 } })
  t.M.connected = false
  expect(await t.send('K', 'roll')).toEqual(refused('not-your-turn'))
  expect([t.state.turn, t.state.turnStep]).toEqual(['M', 'buy'])
})

// ---------- CN-03 mua lô ----------

it('CN-03/AC-02: không đủ CR thì mua bị từ chối, vẫn ở bước buy', async () => {
  const t = table({ K: { credits: 50, position: 39 }, step: 'buy' })
  expect(await t.send('K', 'buy', { build: 0 })).toEqual(refused('not-enough-credits'))
  expect(t.state.turnStep).toBe('buy')
  expect(t.K.credits).toBe(50)
})

// ---------- CN-05 xây ----------

it.each([
  ['CN-05/AC-07: 80 CR không đủ xây 2 cấp', { owners: { 1: 'K' }, levels: { 1: 1 }, K: { credits: 80, position: 1 }, step: 'build' }, 1, 'not-enough-credits'],
  ['CN-05/AC-11: ô khác của mình', { owners: { 1: 'K', 14: 'K' }, K: { position: 1 }, step: 'build' }, 14, 'not-standing'],
  ['CN-05/AC-11: ô của Mực', { owners: { 1: 'K', 14: 'M' }, K: { position: 1 }, step: 'build' }, 14, 'not-standing'],
  ['CN-05/AC-11: bến xe', { owners: { 1: 'K', 5: 'K' }, K: { position: 1 }, step: 'build' }, 5, 'not-standing'],
  ['CN-05/AC-12: đang chờ mua', { K: { position: 1 }, step: 'buy' }, 1, 'must-decide'],
] as [string, Setup, number, string][])('%s thì build trả %4$s', async (_name, setup, tile, reason) => {
  const t = table(setup)
  const before = t.K.credits
  expect(await t.send('K', 'build', { tile, levels: 2 })).toEqual(refused(reason))
  expect(t.K.credits).toBe(before)
})

it('CN-05/AC-07: 150 CR xây 2 cấp ở ô 01 cấp 1 thì trả 100, cấp 3', async () => {
  const t = table({ owners: { 1: 'K' }, levels: { 1: 1 }, K: { credits: 150, position: 1 }, step: 'build' })
  expect(await t.send('K', 'build', { tile: 1, levels: 2 })).toEqual(ok)
  expect([t.K.credits, t.state.levels.get('1')]).toEqual([50, 3])
})

it('CN-05/AC-01: dừng lại ở ô của mình thì mở bước build; vừa ra đôi thì xây xong được tung tiếp', async () => {
  const t = table({ owners: { 1: 'K' }, K: { position: 37 } })
  dice(2, 2)
  await t.send('K', 'roll')
  expect([t.K.position, t.state.turnStep]).toEqual([1, 'build'])
  expect(await t.send('K', 'build', { tile: 1, levels: 1 })).toEqual(ok)
  // Qua ô 00 nhận 250, xây trả 50.
  expect([t.K.credits, t.state.levels.get('1'), t.state.turnStep]).toEqual([2200, 1, 'roll'])
})

it('CN-05/AC-15: ô có nhà thu theo bảng nhà, không gấp đôi', async () => {
  const t = table({ owners: { 1: 'M', 3: 'M' }, levels: { 1: 1 }, K: { position: 36 } })
  dice(2, 3)
  await t.send('K', 'roll')
  expect(t.K.position).toBe(1)
  expect(t.M.credits).toBe(2020)
  expect(t.state.lastRent).toMatchObject({ rent: 20, paid: 20, doubled: false, level: 1 })
})

// ---------- CN-26 hội chợ ----------

it('CN-26/AC-05: đứng ô 20 thì chọn chỗ mở hội chợ, rồi sang bước end, hoặc roll nếu vừa ra đôi', async () => {
  for (const [a, b, next] of [[1, 2, 'end'], [2, 2, 'roll']] as const) {
    const t = table({ owners: { 1: 'K', 39: 'K' }, K: { position: 20 - a - b } })
    dice(a, b)
    await t.send('K', 'roll')
    expect([t.K.position, t.state.turnStep, t.state.festival]).toEqual([20, 'festival', -1])
    expect(await t.send('K', 'pickFestival', { tile: 39 })).toEqual(ok)
    expect([t.state.festival, t.state.turnStep]).toEqual([39, next])
  }
})

// ---------- CN-04 ra đôi khỏi trả thuê ----------

it('CN-04/AC-10: vừa ra đôi mà vào nhà người khác thì khỏi trả, khỏi hỏi mua lại, được tung tiếp', async () => {
  // Đất có nhà, bến xe, và người chỉ còn 5 CR.
  for (const [tile, levels, credits] of [[27, 2, 2000], [25, 0, 2000], [39, 4, 5]] as const) {
    const t = table({ owners: { [tile]: 'M' }, levels: levels ? { [tile]: levels } : {}, K: { credits, position: tile - 4 } })
    dice(2, 2)
    expect(await t.send('K', 'roll')).toEqual(ok)
    expect([t.K.position, t.K.credits, t.M.credits, t.state.turnStep, t.state.debt.debtor]).toEqual([tile, credits, 2000, 'roll', ''])
    expect([...t.state.log].map((l) => [l.reason, l.from, l.to, l.amount, l.tile])).toEqual([['spared', 'K', 'M', 0, tile]])
    expect(t.state.lastRent.tile).toBe(-1)
  }
})

it('CN-04/AC-13: hết đôi, hay ra đôi để rời Đảo Mất Sóng, thì vẫn trả thuê', async () => {
  const t = table({ owners: { 25: 'M', 28: 'M' }, K: { position: 21 } })
  dice(2, 2)
  await t.send('K', 'roll')
  dice(1, 2)
  await t.send('K', 'roll')
  expect([...t.state.log].map((l) => l.reason)).toEqual(['spared', 'rent'])
  expect([t.K.credits < 2000, t.K.credits + t.M.credits, t.state.turnStep]).toEqual([true, 4000, 'end'])

  // Ra đôi khi Mất tín hiệu thì không được tung tiếp, nên trả như thường.
  const j = table({ owners: { 14: 'M' }, K: { position: 10, signalLost: true } })
  dice(2, 2)
  await j.send('K', 'roll')
  expect([...j.state.log].map((l) => l.reason)).toContain('rent')
  expect(j.K.credits).toBeLessThan(2000)
})

// ---------- CN-27 mua lại ----------

it('CN-27/AC-01: trả thuê 330 rồi mua lại 1.120; đang nợ thuê thì trả xong mới được hỏi', async () => {
  const t = table({ owners: { 27: 'M' }, levels: { 27: 2 }, K: { credits: 1870, position: 24 } })
  dice(1, 2)
  await t.send('K', 'roll')
  expect([t.K.credits, t.state.turnStep]).toEqual([1540, 'takeover'])
  expect(await t.send('K', 'takeOver')).toEqual(ok)
  expect([t.K.credits, t.M.credits]).toEqual([420, 3450])
  expect([t.state.owners.get('27'), t.state.levels.get('27'), t.state.turnStep]).toEqual(['K', 2, 'end'])
  expect([...t.state.log].map((l) => [l.reason, l.amount])).toEqual([['rent', 330], ['takeover', 1120]])

  // Nợ thuê 6 với 5 CR: bán xong còn 159 thì không đủ mua lại ô 06 (200), còn 239 thì được hỏi.
  const d = table({ owners: { 6: 'M', 24: 'K' }, K: { credits: 5, position: 3 } })
  dice(1, 2)
  await d.send('K', 'roll')
  expect(d.state.turnStep).toBe('debt')
  await d.send('K', 'payDebt', { sales: [sale(24, 0, true)] })
  expect([d.K.credits, d.state.turnStep]).toEqual([159, 'end'])
  const e = table({ owners: { 6: 'M', 24: 'K', 9: 'K' }, K: { credits: 5, position: 3 } })
  dice(1, 2)
  await e.send('K', 'roll')
  await e.send('K', 'payDebt', { sales: [sale(24, 0, true), sale(9, 0, true)] })
  expect([e.K.credits, e.state.turnStep]).toEqual([239, 'takeover'])
})

it('CN-27/AC-02: bấm Thôi thì ô vẫn của Mực, sang bước end', async () => {
  const t = table({ owners: { 27: 'M' }, levels: { 27: 2 }, K: { credits: 1870, position: 24 } })
  dice(1, 2)
  await t.send('K', 'roll')
  expect(await t.send('K', 'declineTakeOver')).toEqual(ok)
  expect([t.K.credits, t.state.owners.get('27'), t.state.turnStep]).toEqual([1540, 'M', 'end'])
})

// ---------- CN-06 Mất tín hiệu ----------

it('CN-06/AC-07: đi tới ô 10 bằng số đôi thì không Mất tín hiệu, được tung tiếp', async () => {
  const t = table({ K: { position: 4 } })
  dice(3, 3)
  await t.send('K', 'roll')
  expect(t.K).toMatchObject({ position: 10, signalLost: false })
  expect(t.state.turnStep).toBe('roll')
})

it('CN-06/AC-09: ra ô 10 bằng đôi lần thứ ba, lượt sau tung là lần thử 1/3', async () => {
  const t = table({ K: { position: 12, doubles: 2 } })
  dice(2, 2)
  await t.send('K', 'roll')
  await t.send('K', 'goJail')
  expect(t.K).toMatchObject({ position: 10, signalLost: true, signalTries: 0 })
  expect(await t.send('K', 'endTurn')).toEqual(ok)
  t.state.turn = 'K'
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.K).toMatchObject({ position: 10, signalLost: true, signalTries: 1 })
  expect(t.state.turnStep).toBe('end')
})

it('CN-06/AC-10, CN-06/AC-11: trả phí ra khi thiếu CR, khi không Mất tín hiệu', async () => {
  const t = table({ K: { credits: 40, position: 10, signalLost: true } })
  expect(await t.send('K', 'payJail')).toEqual(refused('not-enough-credits'))
  expect(t.K).toMatchObject({ credits: 40, signalLost: true })
  t.K.signalLost = false
  expect(await t.send('K', 'payJail')).toEqual(refused('not-signal-lost'))
})

it('CN-06/AC-16: chủ đang Mất tín hiệu vẫn thu thuê', async () => {
  const t = table({ owners: { 3: 'K' }, K: { signalLost: true, position: 10 }, M: { position: 0 }, turn: 'M' })
  dice(1, 2)
  await t.send('M', 'roll')
  expect(t.M.position).toBe(3)
  expect(t.K.credits).toBe(2004)
})

it('CN-06/AC-19: ô 30, đôi lần ba, lá Quên đóng cước đều dừng lại chờ đi theo cai ngục', async () => {
  const cases = [
    { from: { position: 28 }, roll: [1, 1], at: 30, reason: 'transfer' },
    { from: { position: 12, doubles: 2 }, roll: [2, 2], at: 12, reason: 'triple-double' },
    { from: { position: 32 }, roll: [2, 2], at: 36, reason: 'lost-card' },
  ] as const
  for (const c of cases) {
    const t = table({ K: c.from })
    t.room.decks.troiOi.pile.unshift('troi-oi-5')
    dice(c.roll[0], c.roll[1])
    await t.send('K', 'roll')
    if (c.reason === 'lost-card') await t.send('K', 'pickCard', { index: 0 })
    expect(t.K).toMatchObject({ position: c.at, signalLost: false })
    expect([t.state.turnStep, t.state.arrest]).toEqual(['arrest', c.reason])
    expect(await t.send('K', 'goJail')).toEqual(ok)
    expect(t.K).toMatchObject({ position: 10, signalLost: true, credits: 2000 })
    expect([t.state.turnStep, t.state.arrest, t.state.lastSignal.reason]).toEqual(['end', '', c.reason])
  }
})

it('CN-06/AC-20: mỗi lần không đi mất 50, tới khi chịu đi', async () => {
  const t = table({ K: { position: 30 }, step: 'arrest' })
  t.state.arrest = 'transfer'
  for (const left of [1950, 1900]) {
    expect(await t.send('K', 'refuseJail')).toEqual(ok)
    expect([t.K.credits, t.state.turnStep, t.K.position]).toEqual([left, 'arrest', 30])
  }
  expect([...t.state.log].map((l) => [l.reason, l.from, l.amount])).toEqual([['refuse', 'K', 50], ['refuse', 'K', 50]])
  await t.send('K', 'goJail')
  expect(t.K).toMatchObject({ position: 10, credits: 1900, signalLost: true })
})

it('CN-06/AC-21: còn 30 CR mà không đi thì mất 30, không nợ, không phá sản', async () => {
  const t = table({ K: { position: 30, credits: 30 }, step: 'arrest' })
  for (let i = 0; i < 2; i++) {
    expect(await t.send('K', 'refuseJail')).toEqual(ok)
    expect([t.K.credits, t.K.bankrupt, t.state.turnStep, t.state.debt.debtor]).toEqual([0, false, 'arrest', ''])
  }
})

it('CN-06/AC-23: cai ngục đang chờ thì không làm việc khác; không bị bắt thì không có gì để đi', async () => {
  const t = table({ K: { position: 30 }, step: 'arrest' })
  expect(await t.send('K', 'endTurn')).toEqual(refused('must-go-jail'))
  expect(await t.send('K', 'proposeTrade', { to: 'M', give: side([], 10), get: side() })).toEqual(refused('must-go-jail'))
  t.state.turnStep = 'end'
  for (const type of ['goJail', 'refuseJail']) expect(await t.send('K', type)).toEqual(refused('not-arrested'))
  expect(t.K.credits).toBe(2000)
})

// ---------- CN-07 thẻ ----------

/** Kính đang chọn lá ở ô `position`; lá `card` nằm trên cùng của bộ. */
const drawing = (card: string, position: number, setup: Setup = {}) => {
  const t = table({ ...setup, K: { position, ...setup.K }, step: 'card' })
  const deck = t.room.decks[card.startsWith('hen-xui') ? 'henXui' : 'troiOi']
  deck.pile = [card, ...deck.pile.filter((c) => c !== card)]
  return t
}

it('CN-07/AC-22: tới ô thẻ thì chờ chọn; chọn lá thứ ba thì áp đúng lá đó, ba lá kia vẫn chưa rút', async () => {
  const t = table({ K: { position: 4 } })
  t.room.decks.troiOi.pile = ['troi-oi-1', 'troi-oi-2', 'troi-oi-3', 'troi-oi-6', 'troi-oi-12']
  dice(1, 2)
  await t.send('K', 'roll')
  expect([t.state.turnStep, t.K.credits, t.state.lastCard.player, t.state.lastCard.offer.length]).toEqual(['card', 2000, '', 0])
  expect(await t.send('K', 'pickCard', { index: 2 })).toEqual(ok)
  expect(t.state.lastCard).toMatchObject({ player: 'K', card: 'troi-oi-3', index: 2, amount: 100, paid: 100 })
  expect([...t.state.lastCard.offer]).toEqual(['troi-oi-1', 'troi-oi-2', 'troi-oi-3', 'troi-oi-6'])
  expect([...t.room.decks.troiOi.pile].sort()).toEqual(['troi-oi-1', 'troi-oi-12', 'troi-oi-2', 'troi-oi-6'])
  expect([t.K.credits, t.state.turnStep]).toEqual([1900, 'end'])
})

it('CN-07/AC-24: mọi người góp hay khao mọi người, thiếu thì có bao nhiêu đưa bấy nhiêu', async () => {
  const birthday = drawing('hen-xui-7', 2, { M: { credits: 20 } })
  await birthday.send('K', 'pickCard', { index: 0 })
  expect([birthday.K.credits, birthday.M.credits, birthday.state.turnStep]).toEqual([2020, 0, 'end'])
  const treat = drawing('troi-oi-8', 7, { M: { credits: 20 } })
  await treat.send('K', 'pickCard', { index: 0 })
  expect([treat.K.credits, treat.M.credits]).toEqual([1920, 100])
})

it('CN-07/AC-25: thêm nhà ở ô thấp nhất, mất nhà ở ô cao nhất; không có đất, không có nhà thì thôi', async () => {
  const land = { owners: { 1: 'K', 3: 'K' }, levels: { 1: 2 } } as const
  const levels = async (card: string, position: number, setup: Setup) => {
    const t = drawing(card, position, setup)
    await t.send('K', 'pickCard', { index: 0 })
    expect([t.K.credits, t.state.turnStep]).toEqual([2000, 'end'])
    return Object.fromEntries(t.state.levels.entries())
  }
  expect(await levels('hen-xui-11', 2, land)).toEqual({ 1: 2, 3: 1 })
  expect(await levels('troi-oi-10', 7, land)).toEqual({ 1: 1 })
  expect(await levels('hen-xui-11', 2, {})).toEqual({})
  expect(await levels('troi-oi-10', 7, { owners: { 1: 'K' } })).toEqual({})
})

it('CN-07/AC-28: đang chọn lá thì không làm việc khác; chỗ sai hay sai lúc thì bị từ chối', async () => {
  const t = drawing('hen-xui-1', 2)
  expect(await t.send('K', 'roll')).toEqual(refused('must-pick-card'))
  expect(await t.send('K', 'endTurn')).toEqual(refused('must-pick-card'))
  expect(await t.send('K', 'pickCard', { index: 4 })).toEqual(refused('bad-command'))
  t.state.turnStep = 'end'
  expect(await t.send('K', 'pickCard', { index: 0 })).toEqual(refused('no-card-offer'))
  expect(t.K.credits).toBe(2000)
})

it('CN-07/AC-13: dùng Thẻ thông hành sau khi tung trượt, hay khi đang chờ mua', async () => {
  const t = table({ K: { signalLost: true, signalTries: 1, position: 10, cards: ['hen-xui-6'] }, step: 'end' })
  expect(await t.send('K', 'useCard', { cardId: 'hen-xui-6' })).toEqual(refused('must-end-turn'))
  t.state.turnStep = 'buy'
  expect(await t.send('K', 'useCard', { cardId: 'hen-xui-6' })).toEqual(refused('must-decide'))
  expect([...t.K.cards]).toEqual(['hen-xui-6'])
})

it('CN-07/AC-17: xáo lại chỉ gồm 13 lá đã dùng, không có thẻ đang giữ', async () => {
  const rest = Object.keys(CARDS).filter((c) => c.startsWith('hen-xui') && c !== 'hen-xui-6').sort()
  const t = table({ K: { position: 14, cards: ['hen-xui-6'] }, M: { cards: ['troi-oi-6'] } })
  t.room.decks.henXui = { pile: [], used: [...rest] }
  dice(1, 2)
  await t.send('K', 'roll')
  await t.send('K', 'pickCard', { index: 0 })
  const { pile, used } = t.room.decks.henXui
  expect([...pile, ...used].sort()).toEqual(rest)
  expect(used).toEqual([t.state.lastCard.card])
})

it('CN-07/AC-20: Xe ôm quen đường đưa tới ô 00, nhận lương đúng một lần', async () => {
  const t = table({ K: { position: 30 } })
  t.room.decks.henXui.pile = ['hen-xui-5']
  dice(1, 2)
  await t.send('K', 'roll')
  await t.send('K', 'pickCard', { index: 0 })
  expect(t.K).toMatchObject({ position: 0, credits: 2250 })
  expect(t.state.turnStep).toBe('end')
})

it('CN-07/AC-21: Quên đóng cước đưa ra ô 10, không lương, vừa ra đôi cũng hết lượt', async () => {
  const t = table({ K: { position: 32 } })
  t.room.decks.troiOi.pile = ['troi-oi-5']
  dice(2, 2)
  await t.send('K', 'roll')
  await t.send('K', 'pickCard', { index: 0 })
  await t.send('K', 'goJail')
  expect(t.K).toMatchObject({ position: 10, signalLost: true, credits: 2000 })
  expect(t.state.turnStep).toBe('end')
})

// ---------- CN-08 trả nợ, phá sản ----------

/** Kính đang nợ ngân hàng 100. */
const indebted = (setup: Setup) => {
  const t = table({ step: 'debt', ...setup })
  Object.assign(t.state.debt, { debtor: 'K', creditor: '', amount: 100, reason: 'fee' })
  return t
}

it.each([
  ['CN-08/AC-13: bán nhà ở ô không có nhà', { owners: { 1: 'K' }, K: { credits: 30 } }, [sale(1, 1)], 'no-building'],
  ['CN-08/AC-13: bán quá số cấp đang có', { owners: { 1: 'K' }, levels: { 1: 1 }, K: { credits: 90 } }, [sale(1, 2)], 'no-building'],
  ['CN-08/AC-19: bán ô của Mực', { owners: { 39: 'M' }, K: { credits: 30 } }, [sale(39, 0, true)], 'not-owner'],
] as [string, Setup, object[], string][])('%s', async (_name, setup, sales, reason) => {
  const t = indebted(setup)
  const before = t.K.credits
  expect(await t.send('K', 'payDebt', { sales })).toEqual(refused(reason))
  expect([t.K.credits, t.state.turnStep]).toEqual([before, 'debt'])
})

it('CN-08/AC-18, CN-08/AC-20: ngoài lượt, hay không nợ, thì không bán được', async () => {
  const t = indebted({ owners: { 9: 'M' } })
  expect(await t.send('M', 'payDebt', { sales: [sale(9, 0, true)] })).toEqual(refused('not-your-turn'))
  const free = table({ owners: { 9: 'K' } })
  expect(await free.send('K', 'payDebt', { sales: [sale(9, 0, true)] })).toEqual(refused('no-debt'))
  expect(free.state.owners.get('9')).toBe('K')
})

it('CN-08/AC-21: thiếu tiền Mùa Cưới thì nợ ngân hàng, bán đủ thì trả', async () => {
  const t = table({ owners: { 9: 'K' }, K: { credits: 40, position: 35 } })
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.state.turnStep).toBe('debt')
  expect(t.state.debt).toMatchObject({ debtor: 'K', creditor: '', amount: 50, reason: 'fee' })
  await t.send('K', 'payDebt', { sales: [sale(9, 0, true)] })
  expect(t.K.credits).toBe(70)
  expect(t.state.owners.has('9')).toBe(false)
  expect([t.state.debt.debtor, t.state.turnStep]).toEqual(['', 'end'])
})

it('CN-08/AC-23: trượt lần ba mà thiếu 50 CR thì nợ, quân đã đi, trả xong mới xử lý ô', async () => {
  const t = table({ owners: { 9: 'K' }, K: { credits: 30, position: 10, signalLost: true, signalTries: 2 } })
  dice(2, 4)
  await t.send('K', 'roll')
  expect(t.K).toMatchObject({ position: 16, credits: 30, signalLost: false })
  expect(t.state.debt).toMatchObject({ debtor: 'K', creditor: '', amount: 50, reason: 'signal' })
  await t.send('K', 'payDebt', { sales: [sale(9, 0, true)] })
  expect(t.K.credits).toBe(60)
  expect(t.state.turnStep).toBe('buy')
})

it('CN-08/AC-24: ra đôi rồi mắc nợ phí, trả xong vẫn được tung tiếp', async () => {
  const t = table({ owners: { 14: 'K' }, K: { credits: 30, position: 34 } })
  dice(2, 2)
  await t.send('K', 'roll')
  expect(t.state.debt).toMatchObject({ debtor: 'K', creditor: '', amount: 50, reason: 'fee' })
  await t.send('K', 'payDebt', { sales: [sale(14, 0, true)] })
  expect(t.K.credits).toBe(85)
  expect(t.state.turnStep).toBe('roll')
})

it('CN-08/AC-26: phá sản vì nợ người chơi thì chủ nợ nhận đất trống và tiền bán nhà, thẻ về cuối bộ của nó', async () => {
  const t = table({ owners: { ...topM, 14: 'K' }, levels: { 14: 1, 39: 1 }, K: { credits: 10, position: 36, cards: ['hen-xui-6'] } })
  t.room.decks.henXui = { pile: ['hen-xui-1'], used: ['hen-xui-2'] }
  dice(1, 2)
  await t.send('K', 'roll')
  // Bán hết cũng thiếu: còn một nhịp để năn nỉ hay vay, không bán gì là chịu thua (CN-35).
  expect([t.K.bankrupt, t.state.turnStep, t.state.debt.broke]).toEqual([false, 'debt', true])
  await t.send('K', 'payDebt', { sales: [] })
  expect(t.K.bankrupt).toBe(true)
  expect([t.state.owners.get('14'), t.state.levels.get('14') ?? 0]).toEqual(['M', 0])
  expect(t.M.credits).toBe(2075)
  expect(t.room.decks.henXui).toEqual({ pile: ['hen-xui-1'], used: ['hen-xui-2', 'hen-xui-6'] })
})

it('CN-08/AC-28: gửi lại cùng mã lệnh thì nhận kết quả cũ, chỉ bán và trả một lần', async () => {
  const t = indebted({ owners: { 14: 'K' }, K: { credits: 30 } })
  const cmd = { sales: [sale(14, 0, true)], commandId: 'same' }
  expect(await t.send('K', 'payDebt', cmd)).toEqual({ commandId: 'same', ok: true })
  expect(await t.send('K', 'payDebt', cmd)).toEqual({ commandId: 'same', ok: true, duplicate: true })
  expect(t.K.credits).toBe(35)
})

// ---------- CN-09 giao dịch ----------

it('CN-09/AC-09: gửi đề nghị khi đang ở bước chờ quyết định', async () => {
  const t = table({ owners: { 5: 'K' } })
  const offer = { to: 'M', give: side([5]), get: side([], 20) }
  for (const step of ['buy', 'build', 'takeover']) {
    t.state.turnStep = step
    expect(await t.send('K', 'proposeTrade', offer)).toEqual(refused('must-decide'))
  }
  t.state.turnStep = 'festival'
  expect(await t.send('K', 'proposeTrade', offer)).toEqual(refused('must-pick-festival'))
})

it('CN-09/AC-15: giao dịch lúc đang nợ, đủ CR thì tự trả nợ', async () => {
  const t = table({ owners: { ...topM, 5: 'K' }, K: { credits: 80, position: 36 } })
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.state.debt).toMatchObject({ creditor: 'M', amount: 100 })
  expect(await t.send('K', 'proposeTrade', { to: 'M', give: side([5]), get: side([], 30) })).toEqual(ok)
  expect(await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })).toEqual(ok)
  expect([t.K.credits, t.M.credits]).toEqual([10, 2070])
  expect(t.state.owners.get('5')).toBe('M')
  expect(t.state.debt.debtor).toBe('')
})

it('CN-09/AC-18: tài sản đổi trước lúc đồng ý thì đề nghị bị bỏ, không gì đổi', async () => {
  const t = table({ owners: { 5: 'K' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side([5]), get: side([], 20) })
  const { id } = t.state.trade
  t.state.owners.delete('5')
  expect(await t.send('M', 'acceptTrade', { tradeId: id })).toEqual(refused('trade-invalid'))
  expect([t.K.credits, t.M.credits]).toEqual([2000, 2000])
  expect(t.state.owners.has('5')).toBe(false)
  expect(t.state.trade.id).toBe('')
  expect(t.state.lastTrade.result).toBe('invalid')
})

// ---------- CN-34 giá từng ô, trả giá ----------

const priced = (tiles: number[], prices: number[], credits = 0) => ({ ...side(tiles, credits), prices })

it('CN-34/AC-05: Mực trả giá, Kính gật: tiền theo giá mới, nhật ký một dòng', async () => {
  const t = table({ owners: { 5: 'M' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side(), get: priced([5], [200]) })
  const first = t.state.trade.id
  expect(await t.send('M', 'counterTrade', { tradeId: first, give: priced([5], [260]), get: side() })).toEqual(ok)
  expect(t.state.trade).toMatchObject({ from: 'M', to: 'K', counters: 1 })
  expect(t.state.trade.id).not.toBe(first)
  expect(t.state.trade.deadline - Date.now()).toBeGreaterThan(29_000)
  expect(await t.send('K', 'roll')).toEqual(refused('trade-pending'))
  expect(await t.send('K', 'acceptTrade', { tradeId: t.state.trade.id })).toEqual(ok)
  expect([t.K.credits, t.M.credits]).toEqual([1740, 2260])
  expect(t.state.owners.get('5')).toBe('K')
  expect(t.state.log.filter((e) => e.reason === 'trade').map((e) => [e.from, e.to, e.amount])).toEqual([['K', 'M', 260]])
  expect(t.state.trade).toMatchObject({ id: '', counters: 0 })
  expect(t.state.trade.givePrices.length).toBe(0)
})

it('CN-34/AC-06: trả giá qua lại được ba lần, lần thứ tư thì counter-limit', async () => {
  const t = table({ owners: { 5: 'M' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side(), get: priced([5], [100]) })
  const sell = (n: number) => ({ tradeId: t.state.trade.id, give: priced([5], [n]), get: side() })
  const buy = (n: number) => ({ tradeId: t.state.trade.id, give: side(), get: priced([5], [n]) })
  expect(await t.send('M', 'counterTrade', sell(300))).toEqual(ok)
  expect(await t.send('K', 'counterTrade', buy(150))).toEqual(ok)
  expect(await t.send('M', 'counterTrade', sell(250))).toEqual(ok)
  expect(await t.send('K', 'counterTrade', buy(200))).toEqual(refused('counter-limit'))
  expect(await t.send('K', 'declineTrade', { tradeId: t.state.trade.id })).toEqual(ok)
  expect(t.state.lastTrade).toMatchObject({ from: 'M', to: 'K', result: 'declined' })
  expect(await t.send('K', 'roll')).toEqual(ok)
})

it('CN-34/AC-07: người gửi hay đề nghị cũ thì không trả giá được; giá quá tiền thì đề nghị cũ còn nguyên', async () => {
  const t = table({ owners: { 5: 'M' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side(), get: priced([5], [200]) })
  const { id } = t.state.trade
  const body = { tradeId: id, give: priced([5], [260]), get: side() }
  expect(await t.send('K', 'counterTrade', body)).toEqual(refused('not-trade-target'))
  expect(await t.send('M', 'counterTrade', { ...body, tradeId: 'cu' })).toEqual(refused('no-trade'))
  expect(await t.send('M', 'counterTrade', { ...body, give: priced([5], [9000]) })).toEqual(refused('not-enough-credits'))
  expect(t.state.trade).toMatchObject({ id, from: 'K', counters: 0 })
  expect([...t.state.trade.getPrices]).toEqual([200])
})

it('CN-34/AC-08: đang nợ, được trả giá rồi gật thì đủ tiền là tự trả nợ', async () => {
  const t = table({ owners: { ...topM, 5: 'K' }, K: { credits: 80, position: 36 } })
  dice(1, 2)
  await t.send('K', 'roll')
  await t.send('K', 'proposeTrade', { to: 'M', give: priced([5], [200]), get: side() })
  expect(await t.send('M', 'counterTrade', { tradeId: t.state.trade.id, give: side(), get: priced([5], [50]) })).toEqual(ok)
  expect(await t.send('K', 'acceptTrade', { tradeId: t.state.trade.id })).toEqual(ok)
  expect([t.K.credits, t.M.credits]).toEqual([30, 2050])
  expect(t.state.debt.debtor).toBe('')
})

it('CN-34/AC-09: trang cũ gửi đề nghị không kèm giá vẫn được, không tính tiền ô', async () => {
  const t = table({ owners: { 5: 'M' } })
  expect(await t.send('K', 'proposeTrade', { to: 'M', give: side([], 30), get: side([5]) })).toEqual(ok)
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })
  expect([t.K.credits, t.M.credits]).toEqual([1970, 2030])
})

// ---------- CN-10 lưu ván ----------

it('CN-10/AC-09: khôi phục khi đề nghị đang chờ thì còn đủ 30 giây, vẫn đồng ý được', async () => {
  const t = table({ owners: { 5: 'K' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side([5]), get: side([], 20) })
  const { save } = saved.at(-1)!
  save.state.trade.deadline = Date.now() - 60_000
  const back = new GameRoom()
  const room = back as unknown as Inner
  await back.onCreate({ restore: save })
  expect(room.state.trade.deadline - Date.now()).toBeGreaterThan(29_000)
  expect(await sender(room)('M', 'acceptTrade', { tradeId: room.state.trade.id })).toEqual(ok)
  expect(room.state.owners.get('5')).toBe('M')
})

it('CN-10/AC-10: đề nghị hết giờ cũng được lưu', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const later = async (room: Inner, ms: number) => {
    room.clock.tick()
    vi.advanceTimersByTime(ms)
    room.clock.tick()
    await room.queue
  }
  const t = table({ owners: { 5: 'K' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side([5]), get: side([], 20) })
  await later(t.room, 31_000)
  expect(saved.at(-1)!.commandId).toMatch(/^timer:trade:/)
  expect(saved.at(-1)!.save.state.lastTrade.result).toBe('expired')
})

it('CN-10/AC-16: đang chọn người đi trước thì không lưu', async () => {
  const { room, state } = open('order')
  dice(3, 4)
  expect(await sender(room)('K', 'orderRoll')).toEqual(ok)
  expect(state.phase).toBe('order')
  expect(saved).toEqual([])
})

it('CN-10/AC-17: lệnh cuối của ván lưu với phase ended', async () => {
  const t = table()
  await t.send('K', 'surrender')
  expect(t.state.winner).toBe('M')
  expect(saved.at(-1)!.save.state.phase).toBe('ended')
})

// ---------- CN-11, CN-13 quyền ----------

it('CN-11/AC-07: máy chủ có Supabase thì thiếu token, hay chỉ có tên, bị từ chối auth-failed (4401)', async () => {
  const old = GameRoom.verifier
  GameRoom.verifier = createVerifier({ SUPABASE_URL: 'https://example.supabase.co' })
  try {
    for (const options of [{}, { name: 'Kinh' }]) {
      await expect(GameRoom.onAuth(undefined as never, options, {} as never)).rejects.toMatchObject({ code: 4401, message: 'auth-failed' })
    }
  } finally {
    GameRoom.verifier = old
  }
})

it('CN-11/AC-12: tài khoản khác đặt trùng tên không lấy được ghế', async () => {
  const { game, state } = open()
  const client = { sessionId: 'T', auth: { uid: 'tom' }, send: () => {} }
  await expect(game.onJoin(client as never, { name: 'Kinh' })).rejects.toMatchObject({ code: 4404, message: 'no-seat' })
  expect(state.players.has('T')).toBe(false)
})

it('CN-13/AC-13: người phá sản, hay ván chưa chơi, không mở được phiếu bot', async () => {
  const t = table({ K: { bankrupt: true } })
  t.M.connected = false
  t.M.absent = true
  expect(await t.send('K', 'requestBot', { seat: 'M' })).toEqual(refused('bankrupt'))
  t.K.bankrupt = false
  t.state.phase = 'lobby'
  expect(await t.send('K', 'requestBot', { seat: 'M' })).toEqual(refused('wrong-phase'))
  expect(t.state.vote.id).toBe('')
  expect(t.M.bot).toBe(false)
})

// ---------- CN-20 phòng chờ ----------

it('CN-20/AC-16: chỉ chủ phòng vào game, và chỉ khi mọi người khác sẵn sàng', async () => {
  const { room, state } = open('lobby')
  const send = sender(room)
  state.players.get('M')!.ready = false
  expect(await send('K', 'setReady', { ready: true })).toEqual(refused('is-host'))
  expect(await send('K', 'startGame')).toEqual(refused('not-ready'))
  expect(await send('M', 'setReady', { ready: true })).toEqual(ok)
  expect(state.phase).toBe('lobby')
  expect(await send('M', 'startGame')).toEqual(refused('not-host'))
  expect(await send('K', 'startGame')).toEqual(ok)
  expect(state.phase).toBe('order')
})

it('CN-20/AC-17: chủ phòng rời thì người kế lên thay, vào game được', async () => {
  const { game, room, state } = open('lobby')
  const send = sender(room)
  state.players.set('S', newPlayer({ name: 'Song', character: 'song', connected: true }))
  for (const id of ['K', 'M', 'S']) room.seats.set(id, id)
  for (const id of ['M', 'S']) state.players.get(id)!.ready = true
  await game.onLeave({ sessionId: 'K' } as never)
  expect([...state.players.keys()]).toEqual(['M', 'S'])
  expect([state.phase, state.players.get('M')!.ready, state.players.get('S')!.ready]).toEqual(['lobby', false, true])
  expect(await send('M', 'pickCharacter', { character: 'lua' })).toEqual(ok)
  expect(await send('M', 'startGame')).toEqual(ok)
  expect(state.phase).toBe('order')
})

it('CN-20/AC-18: nhân vật được gán sẵn thì nhường được, tự chọn hay sẵn sàng thì giữ chắc', async () => {
  const { room, state } = open('lobby')
  const send = sender(room)
  const [K, M] = [state.players.get('K')!, state.players.get('M')!]
  Object.assign(K, { character: 'kinh', picked: false, ready: false })
  Object.assign(M, { character: 'muc', picked: false, ready: false })
  // Mực chỉ được gán sẵn cho M: chủ phòng lấy được, hai bên đổi cho nhau.
  expect(await send('K', 'pickCharacter', { character: 'muc' })).toEqual(ok)
  expect([K.character, K.picked, M.character, M.picked]).toEqual(['muc', true, 'kinh', false])
  // K đã tự chọn thì M không lấy lại được.
  expect(await send('M', 'pickCharacter', { character: 'muc' })).toEqual(refused('character-taken'))
  // M sẵn sàng là đã ưng Kính; bỏ sẵn sàng thì vẫn là của M.
  await send('M', 'setReady', { ready: true })
  expect(await send('K', 'pickCharacter', { character: 'kinh' })).toEqual(refused('character-taken'))
  await send('M', 'setReady', { ready: false })
  expect(await send('K', 'pickCharacter', { character: 'kinh' })).toEqual(refused('character-taken'))
  expect(await send('K', 'pickCharacter', { character: 'lua' })).toEqual(ok)
  expect([K.character, M.character]).toEqual(['lua', 'kinh'])
})

it('CN-19/AC-13: bot tung xong thì chờ các máy xóc và đi hết rồi mới làm việc kế tiếp', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = table({ step: 'end', owners: { 19: 'M' }, levels: { 19: 5 }, M: { position: 16 } })
  t.M.bot = true
  const later = async (ms: number) => {
    t.room.clock.tick()
    vi.advanceTimersByTime(ms)
    t.room.clock.tick()
    await t.room.queue
  }
  expect(await t.send('K', 'endTurn')).toEqual(ok)
  dice(1, 2)
  await later(2_100)
  expect([t.M.position, t.state.turn]).toEqual([19, 'M'])
  await later(6_000)
  expect(t.state.turn).toBe('M')
  await later(600)
  expect(t.state.turn).toBe('K')
})

// ---------- CN-28 đồng hồ lượt ----------

/** Cho đồng hồ của phòng chạy thêm `ms`, rồi chờ việc vừa tới giờ làm xong. */
function clockOf(room: Inner) {
  return async (ms: number) => {
    room.clock.tick()
    vi.advanceTimersByTime(ms)
    room.clock.tick()
    await room.queue
  }
}

it('CN-28/AC-02: hết 45 giây thì tự bỏ qua, tự kết thúc lượt; lượt sau người đó còn 15 giây', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = table({ step: 'end', M: { position: 0 } })
  const later = clockOf(t.room)
  expect(await t.send('K', 'endTurn')).toEqual(ok)
  expect([t.state.turnMs, t.state.turnDeadline - Date.now()]).toEqual([45_000, 45_000])
  dice(1, 2)
  await later(44_000)
  expect([t.M.position, t.M.idle]).toEqual([0, false])
  await later(1_100)
  // Tự tung tới ô 03 chưa ai mua, rồi tự bỏ qua, rồi tự hết lượt theo nhịp bot.
  expect([t.M.position, t.M.idle, t.state.turnStep]).toEqual([3, true, 'buy'])
  await later(6_600)
  expect([t.state.turnStep, t.state.owners.size]).toEqual(['end', 0])
  await later(2_100)
  expect(t.state.turn).toBe('K')
  t.state.turnStep = 'end'
  expect(await t.send('K', 'endTurn')).toEqual(ok)
  expect(t.state.turnMs).toBe(15_000)
})

it('CN-28/AC-03: bấm gì đó là hết ngủ quên, đồng hồ đủ giờ trở lại', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = table({ step: 'end' })
  t.M.idle = true
  await t.send('K', 'endTurn')
  expect(t.state.turnMs).toBe(15_000)
  expect(await t.send('M', 'endTurn')).toEqual(refused('must-roll'))
  expect([t.M.idle, t.state.turnMs]).toEqual([false, 45_000])
})

it('CN-28/AC-04: hết giờ khi đang nợ thì tự bán vừa đủ rồi trả', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = table({ step: 'debt', owners: { 1: 'K', 39: 'K' }, levels: { 1: 2 }, K: { credits: 0 } })
  Object.assign(t.state.debt, { debtor: 'K', creditor: 'M', amount: 30, reason: 'rent' })
  t.room.afterDebt = 'finish'
  const later = clockOf(t.room)
  // Lệnh của Mực không đổi việc đang chờ; dùng để ván phát state và đồng hồ bắt đầu chạy.
  await t.send('M', 'requestPause')
  await t.send('M', 'answerVote', { voteId: t.state.vote.id, agree: false })
  await later(45_100)
  expect([t.state.debt.debtor, t.M.credits, t.state.owners.has('39'), t.state.turnStep]).toEqual(['', 2030, true, 'end'])
})

it('CN-28/AC-05: chờ trả lời giao dịch, rớt mạng hay tạm dừng thì đồng hồ đứng', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = table({ step: 'end' })
  const later = clockOf(t.room)
  await t.send('K', 'endTurn')
  await later(40_000)
  t.state.owners.set('1', 'M')
  expect(await t.send('M', 'proposeTrade', { to: 'K', give: side([1]), get: side([], 50) })).toEqual(ok)
  expect(t.state.turnDeadline).toBe(0)
  await later(20_000)
  expect(t.state.turn).toBe('M')
  await t.send('K', 'declineTrade', { tradeId: t.state.trade.id })
  // Còn 5 giây lúc gửi, nhưng ít nhất phải có 15 giây để xem lại.
  expect(t.state.turnDeadline - Date.now()).toBe(15_000)
  t.room.seats.set('M', 'M')
  await (t.game as unknown as { applyChange(tag: string, job: () => void): Promise<void> }).applyChange('drop', () => (t.M.connected = false))
  expect(t.state.turnDeadline).toBe(0)
  await later(60_000)
  expect([t.state.turn, t.M.position]).toEqual(['M', 0])
})

it('CN-28/AC-06: chọn người đi trước cũng có giờ, ai chưa tung thì được tung giùm', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const { room, state } = open('order')
  state.order.clear()
  state.turn = ''
  const later = clockOf(room)
  dice(6, 6)
  expect(await sender(room)('K', 'orderRoll')).toEqual(ok)
  dice(1, 2)
  await later(49_600)
  expect([state.phase, state.turn, state.players.get('M')!.idle]).toEqual(['playing', 'K', true])
})

it('CN-28/AC-16: câu trêu phát cho cả phòng, không đổi ván; nói dồn hay câu lạ thì bỏ', async () => {
  const t = table()
  const sent: unknown[] = []
  t.game.broadcast = ((type: string, m: unknown) => sent.push([type, m])) as never
  const say = (line: unknown) => t.room.messages.say!({ sessionId: 'M' }, { type: 'say', commandId: 'x', stateVersion: 0, line })
  const before = t.state.stateVersion
  for (const line of [3, 4, 99, 'a']) say(line)
  await t.room.queue
  expect(sent).toEqual([['said', { seat: 'M', line: 3 }]])
  expect([t.state.stateVersion, saved.length]).toEqual([before, 0])
})

it('CN-28/AC-21: máy chủ đếm tiền thuê, số nhà, số lần ra đảo và ghi thứ hạng lúc ra khỏi ván', async () => {
  const t = table({ step: 'roll', owners: { 39: 'M', 37: 'M' }, K: { position: 36 } })
  dice(1, 2)
  expect(await t.send('K', 'roll')).toEqual(ok)
  expect([t.K.rentOut, t.M.rentIn]).toEqual([100, 100])
  t.state.turnStep = 'build'
  t.state.turn = 'M'
  t.M.position = 39
  expect(await t.send('M', 'build', { tile: 39, levels: 2 })).toEqual(ok)
  expect(t.M.built).toBe(2)
  t.state.round = 7
  expect(await t.send('K', 'surrender')).toEqual(ok)
  expect([t.state.phase, t.state.winner, t.K.place, t.K.outRound, t.K.outBy, t.M.place]).toEqual(['ended', 'M', 2, 7, 'surrender', 0])
})

// ---------- CN-35 vay nợ ----------

const terms = (amount: number, rate = 20, term = 5, tile = -1) => ({ amount, rate, term, tile })
const book = (t: ReturnType<typeof table>) => t.state.loans.map((l) => [l.lender, l.borrower, l.amount, l.due, l.tile])
/** Sổ nợ dựng sẵn; mặc định Kính nợ Mực 240, tới hạn vòng 2. */
function owe(t: ReturnType<typeof table>, l: Partial<{ id: string; lender: string; borrower: string; amount: number; due: number; tile: number; extended: boolean }> = {}) {
  t.state.loans.push(new LoanState({ id: 'l0', lender: 'M', borrower: 'K', amount: 240, due: 2, tile: -1, extended: false, ...l }))
}
/** Mực hết lượt ở vòng 1: vòng 2 tới lượt Kính, các khoản hẹn vòng 2 tới hạn. */
const nextRound = (t: ReturnType<typeof table>) => t.send('M', 'endTurn')

it('CN-35/AC-07: Mực gật thì tiền sang Kính, sổ nợ ghi 240 hẹn vòng 6 kèm ô làm tin', async () => {
  const t = table({ owners: { 39: 'K' }, K: { credits: 100 } })
  expect(await t.send('K', 'askLoan', { to: 'M', ...terms(200, 20, 5, 39) })).toEqual(ok)
  expect([t.state.trade.kind, t.state.trade.borrower, t.state.trade.to]).toEqual(['loan', 'K', 'M'])
  expect(t.K.credits).toBe(100)
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })
  expect([t.K.credits, t.M.credits]).toEqual([300, 1800])
  expect(book(t)).toEqual([['M', 'K', 240, 6, 39]])
  expect(t.state.log.map((e) => [e.from, e.to, e.amount, e.reason])).toEqual([['M', 'K', 200, 'loan']])
})

it('CN-35/AC-08: Mực đòi lãi 50%, Kính gật thì vay theo giá của Mực; đổi đất không trả giá được bằng lệnh vay', async () => {
  const t = table()
  await t.send('K', 'askLoan', { to: 'M', ...terms(200, 0) })
  const first = t.state.trade.id
  expect(await t.send('M', 'counterTrade', { tradeId: first, give: side(), get: side([], 10) })).toEqual(refused('no-trade'))
  await t.send('M', 'counterLoan', { tradeId: first, ...terms(100, 50, 3) })
  expect([t.state.trade.from, t.state.trade.borrower, t.state.trade.counters]).toEqual(['M', 'K', 1])
  await t.send('K', 'acceptTrade', { tradeId: t.state.trade.id })
  expect([t.K.credits, t.M.credits]).toEqual([2100, 1900])
  expect(book(t)).toEqual([['M', 'K', 150, 4, -1]])
})

it('CN-35/AC-09: vay ngân hàng nhận tiền ngay, mỗi người một khoản; ngoài lượt thì không vay được', async () => {
  const t = table({ owners: { 39: 'K' }, K: { credits: 0 } })
  const max = bankLimit('K', { owners: { 39: 'K' }, levels: {} }, [], 1)
  expect(await t.send('K', 'askLoan', { to: '', ...terms(max + 10) })).toEqual(refused('bank-limit'))
  expect(await t.send('K', 'askLoan', { to: '', ...terms(max) })).toEqual(ok)
  expect(t.K.credits).toBe(max)
  expect(book(t)).toEqual([['', 'K', Math.ceil(max * 1.2), 6, -1]])
  expect(await t.send('K', 'askLoan', { to: '', ...terms(10) })).toEqual(refused('bank-limit'))
  expect(await t.send('M', 'askLoan', { to: 'K', ...terms(10) })).toEqual(refused('not-your-turn'))
})

it('CN-35/AC-10: tới hạn thì đầu lượt tự trừ rồi mới tung', async () => {
  const t = table({ turn: 'M', step: 'end' })
  owe(t)
  await nextRound(t)
  expect([t.K.credits, t.M.credits, t.state.turn, t.state.turnStep, t.state.loans.length]).toEqual([1760, 2240, 'K', 'roll', 0])
})

it('CN-35/AC-11: tới hạn mà thiếu thì vào bảng trả nợ, bán đủ thì trả rồi tung', async () => {
  const t = table({ turn: 'M', step: 'end', owners: { 39: 'K' }, K: { credits: 0 } })
  owe(t, { amount: 100 })
  await nextRound(t)
  expect([t.state.turnStep, t.state.debt.reason, t.state.debt.amount, t.state.debt.broke]).toEqual(['debt', 'repay', 100, false])
  await t.send('K', 'payDebt', { sales: [sale(39, 0, true)] })
  expect([t.state.turnStep, t.state.loans.length, t.M.credits]).toEqual(['roll', 0, 2100])
})

it('CN-35/AC-12: tới hạn không trả nổi thì ô làm tin cùng nhà về Mực, Kính chơi tiếp', async () => {
  const t = table({ turn: 'M', step: 'end', owners: { 39: 'K' }, levels: { 39: 2 }, K: { credits: 50 } })
  owe(t, { tile: 39 })
  await nextRound(t)
  expect([t.state.owners.get('39'), t.state.levels.get('39'), t.K.credits, t.K.bankrupt, t.state.turnStep, t.state.loans.length]).toEqual(['M', 2, 50, false, 'roll', 0])
})

it('CN-35/AC-13: ô làm tin không bán, không đổi được; có người mua lại thì tiền trả nợ trước', async () => {
  const t = table({ owners: { 14: 'K' }, K: { credits: 0 }, step: 'end' })
  owe(t, { tile: 14, amount: 60 })
  expect(await t.send('K', 'proposeTrade', { to: 'M', give: side([14]), get: side([], 50) })).toEqual(refused('tile-pledged'))
  Object.assign(t.state.debt, { debtor: 'K', amount: 50, reason: 'fee' })
  t.state.turnStep = 'debt'
  expect(await t.send('K', 'payDebt', { sales: [sale(14, 0, true)] })).toEqual(refused('tile-pledged'))

  const u = table({ owners: { 14: 'K' }, K: { credits: 0 }, M: { position: 14 }, turn: 'M', step: 'takeover' })
  owe(u, { tile: 14, amount: 60 })
  const price = takeOverPrice(14, 0)
  await u.send('M', 'takeOver')
  expect([u.K.credits, u.M.credits, u.state.loans.length, u.state.owners.get('14')]).toEqual([price - 60, 2000 - price + 60, 0, 'M'])
})

it('CN-35/AC-14: xin khất một lần, thêm 2 vòng; ngân hàng không cho khất', async () => {
  const t = table()
  owe(t)
  owe(t, { id: 'l1', lender: '', due: 3 })
  expect(await t.send('K', 'askExtend', { loanId: 'l1' })).toEqual(refused('bank-loan'))
  await t.send('K', 'askExtend', { loanId: 'l0' })
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })
  expect(t.state.loans.map((l) => [l.id, l.due, l.extended])).toEqual([['l0', 4, true], ['l1', 3, false]])
  expect(await t.send('K', 'askExtend', { loanId: 'l0' })).toEqual(refused('already-extended'))
})

it('CN-35/AC-14: tới hạn không có tiền mà Mực cho khất thì Kính tung tiếp', async () => {
  const t = table({ turn: 'M', step: 'end', K: { credits: 0 } })
  owe(t)
  await nextRound(t)
  expect([t.state.turnStep, t.state.debt.broke]).toEqual(['debt', true])
  await t.send('K', 'askExtend', { loanId: 'l0' })
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })
  expect([t.state.turnStep, t.state.debt.debtor, t.state.loans[0]!.due]).toEqual(['roll', '', 4])
})

/** Kính 10 CR, không có gì để bán, vào ô 39 của Mực thuê 100. */
async function brokeOnRent() {
  const t = table({ owners: topM, K: { credits: 60, position: 36 } })
  dice(1, 2)
  await t.send('K', 'roll')
  expect([t.state.turnStep, t.state.debt.amount, t.state.debt.broke]).toEqual(['debt', 100, true])
  return t
}

it('CN-35/AC-15: năn nỉ, Mực giảm nửa thì trả 50 rồi đi tiếp', async () => {
  const t = await brokeOnRent()
  await t.send('K', 'begRent')
  expect([t.state.trade.kind, t.state.trade.to, t.state.trade.amount]).toEqual(['rent', 'M', 100])
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id, how: 'half' })
  expect([t.K.credits, t.M.credits, t.state.turnStep, t.K.bankrupt]).toEqual([10, 2050, 'end', false])
})

it('CN-35/AC-16: năn nỉ, Mực cho ghi nợ thì 100 vào sổ, không lãi, hẹn 5 vòng', async () => {
  const t = await brokeOnRent()
  await t.send('K', 'begRent')
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id, how: 'owe' })
  expect([t.K.credits, t.state.turnStep]).toEqual([60, 'end'])
  expect(book(t)).toEqual([['M', 'K', 100, 6, -1]])
})

it('CN-35/AC-17: Mực lắc đầu thì không năn nỉ lại được; vay đủ thì tự trả, không thì chịu thua', async () => {
  const t = await brokeOnRent()
  await t.send('K', 'begRent')
  await t.send('M', 'declineTrade', { tradeId: t.state.trade.id })
  expect(await t.send('K', 'begRent')).toEqual(refused('already-begged'))
  await t.send('K', 'askLoan', { to: 'M', ...terms(40) })
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })
  expect([t.K.credits, t.K.bankrupt, t.state.debt.debtor]).toEqual([0, false, ''])

  const u = await brokeOnRent()
  await u.send('K', 'payDebt', { sales: [] })
  expect([u.K.bankrupt, u.state.winner]).toEqual([true, 'M'])
})

it('CN-35/AC-18: chủ nhà đang có bot đánh thay thì không ai để năn nỉ, thiếu là phá sản như cũ', async () => {
  const t = table({ owners: topM, K: { credits: 60, position: 36 } })
  t.M.bot = true
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.K.bankrupt).toBe(true)
})

it('CN-35/AC-19: Kính bỏ cuộc thì ô làm tin về Mực, khoản Kính nợ xoá, ai nợ Kính thì nợ ngân hàng', async () => {
  const t = table({ owners: { 39: 'K', 14: 'K' } })
  t.state.players.set('S', newPlayer({ name: 'Song', character: '', connected: true }))
  t.state.order.push('S')
  owe(t, { tile: 39 })
  owe(t, { id: 'l1', lender: 'K', borrower: 'S', due: 9 })
  await t.send('K', 'surrender')
  expect([t.state.owners.get('39'), t.state.owners.has('14')]).toEqual(['M', false])
  expect(book(t)).toEqual([['', 'S', 240, 9, -1]])
})

it('CN-35/AC-20: trả sớm đủ cả lãi thì hết nợ', async () => {
  const t = table()
  owe(t, { due: 9 })
  expect(await t.send('M', 'repayLoan', { loanId: 'l0' })).toEqual(refused('not-your-turn'))
  await t.send('K', 'repayLoan', { loanId: 'l0' })
  expect([t.K.credits, t.M.credits, t.state.loans.length]).toEqual([1760, 2240, 0])
})

/** Kính 0 CR, không có gì để bán, tới hạn `amount` của ngân hàng. */
async function brokeOnBank(amount: number, bot = false) {
  const t = table({ turn: 'M', step: 'end', K: { credits: 0 } })
  t.M.bot = bot
  owe(t, { lender: '', amount })
  await nextRound(t)
  return t
}

it('CN-35/AC-28: tới hạn ngân hàng mà bán hết vẫn thiếu thì chờ Kính vay Mực hoặc nhận lì xì, đủ là tung tiếp', async () => {
  const t = await brokeOnBank(240)
  expect([t.K.bankrupt, t.state.turnStep, t.state.debt.creditor, t.state.debt.broke]).toEqual([false, 'debt', '', true])
  expect(await t.send('K', 'askExtend', { loanId: 'l0' })).toEqual(refused('bank-loan'))
  await t.send('K', 'askLoan', { to: 'M', ...terms(240) })
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })
  expect([t.K.credits, t.M.credits, t.state.turn, t.state.turnStep, t.state.debt.debtor]).toEqual([0, 1760, 'K', 'roll', ''])
  expect(book(t)).toEqual([['M', 'K', 288, 7, -1]])

  const u = await brokeOnBank(50)
  await u.send('M', 'giveGift', { to: 'K', amount: 50, line: 0 })
  expect([u.K.credits, u.state.turnStep, u.state.loans.length]).toEqual([0, 'roll', 0])
})

it('CN-35/AC-28: chịu thua thì phá sản; trong ván chỉ còn bot thì không ai cho vay, thua ngay', async () => {
  const t = await brokeOnBank(240)
  await t.send('K', 'payDebt', { sales: [] })
  expect([t.K.bankrupt, t.state.winner]).toEqual([true, 'M'])
  expect((await brokeOnBank(240, true)).K.bankrupt).toBe(true)
})

// ---------- CN-36 chơi với nhau ----------

/** Thêm Song vào bàn: còn hai đối thủ thì lá chỉ mặt mới phải chọn. */
const withSong = <T extends ReturnType<typeof table>>(t: T, credits = 2000) => {
  t.state.players.set('S', newPlayer({ name: 'Song', character: '', connected: true }))
  t.state.order.push('S')
  const S = t.state.players.get('S')!
  S.credits = credits
  return Object.assign(t, { S })
}

it('CN-36/AC-04: rút Đòi nợ giùm thì phải chỉ một người; người đó đưa 150, rồi đi tiếp', async () => {
  const t = withSong(drawing('hen-xui-15', 2))
  await t.send('K', 'pickCard', { index: 0 })
  expect([t.state.turnStep, t.K.credits, t.state.lastCard.target]).toEqual(['point', 2000, ''])
  expect(await t.send('K', 'endTurn')).toEqual(refused('must-point'))
  expect(await t.send('K', 'pointAt', { to: 'K' })).toEqual(refused('bad-target'))
  expect(await t.send('K', 'pointAt', { to: 'X' })).toEqual(refused('bad-target'))
  expect(await t.send('M', 'pointAt', { to: 'S' })).toEqual(refused('not-your-turn'))
  expect(await t.send('K', 'pointAt', { to: 'S' })).toEqual(ok)
  expect([t.K.credits, t.M.credits, t.S.credits, t.state.turnStep]).toEqual([2150, 2000, 1850, 'end'])
  expect(t.state.lastCard).toMatchObject({ card: 'hen-xui-15', target: 'S', paid: 150 })
  expect(await t.send('K', 'pointAt', { to: 'S' })).toEqual(refused('no-point'))
})

it('CN-36/AC-05: bàn hai người thì khỏi chọn; hoá đơn chia đôi, mỗi người trả ngân hàng 100', async () => {
  const t = drawing('troi-oi-15', 7, { M: { credits: 30 } })
  await t.send('K', 'pickCard', { index: 0 })
  expect([t.K.credits, t.M.credits, t.state.turnStep, t.state.lastCard.target, t.state.lastCard.paid]).toEqual([1900, 0, 'end', 'M', 130])
  expect(t.state.log.slice(-2).map((e) => [e.from, e.to, e.amount, e.reason])).toEqual([['K', '', 100, 'card'], ['M', '', 30, 'card']])
})

it('CN-36/AC-06: để hết giờ lúc chỉ mặt thì máy chỉ người nhiều tiền nhất', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = withSong(drawing('hen-xui-16', 2, { M: { credits: 900 } }), 1500)
  await t.send('K', 'pickCard', { index: 0 })
  vi.advanceTimersByTime(300_000)
  t.room.clock.tick()
  await t.room.queue
  expect([t.M.credits, t.S.credits, t.K.credits, t.state.lastCard.target]).toEqual([900, 1350, 2000, 'S'])
})

it('CN-36/AC-07: lì xì được cả khi chưa tới lượt, sai mức hay thiếu tiền thì không', async () => {
  const t = table({ M: { credits: 60 } })
  expect(await t.send('M', 'giveGift', { to: 'K', amount: 50, line: 2 })).toEqual(ok)
  expect([t.K.credits, t.M.credits, t.state.turn, t.state.turnStep]).toEqual([2050, 10, 'K', 'roll'])
  expect(t.state.lastGift).toMatchObject({ from: 'M', to: 'K', amount: 50, line: 2 })
  expect(t.state.log.at(-1)).toMatchObject({ from: 'M', to: 'K', amount: 50, reason: 'gift' })
  expect(await t.send('M', 'giveGift', { to: 'K', amount: 20, line: 0 })).toEqual(refused('not-enough-credits'))
  expect(await t.send('K', 'giveGift', { to: 'M', amount: 1, line: 0 })).toEqual(refused('bad-gift'))
  expect(await t.send('K', 'giveGift', { to: 'M', amount: '50', line: 0 })).toEqual(refused('bad-command'))
})

it('CN-36/AC-08: lì xì cứu người đang thiếu tiền thuê: đủ thì tự trả và thôi năn nỉ; người đang thiếu không lì xì được', async () => {
  const t = await brokeOnRent()
  await t.send('K', 'begRent')
  expect(await t.send('K', 'giveGift', { to: 'M', amount: 50, line: 0 })).toEqual(refused('in-debt'))
  await t.send('M', 'giveGift', { to: 'K', amount: 50, line: 0 })
  expect([t.K.credits, t.M.credits, t.state.turnStep, t.state.trade.id, t.K.bankrupt]).toEqual([10, 2050, 'end', '', false])
})

it('CN-36/AC-09: cho vay, bớt tiền thuê, lì xì và trả giá đều cộng vào số liệu cuối ván', async () => {
  const t = await brokeOnRent()
  await t.send('K', 'begRent')
  await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id, how: 'half' })
  await t.send('M', 'giveGift', { to: 'K', amount: 20, line: 0 })
  await t.send('K', 'askLoan', { to: 'M', amount: 200, rate: 0, term: 5, tile: -1 })
  await t.send('M', 'counterLoan', { tradeId: t.state.trade.id, amount: 100, rate: 50, term: 3, tile: -1 })
  await t.send('K', 'acceptTrade', { tradeId: t.state.trade.id })
  expect([t.M.lent, t.M.kind, t.M.haggled, t.K.borrowed]).toEqual([100, 70, 1, 100])
})

/** Hết lượt M (người cuối) ở vòng `round`: sang vòng kế. */
async function rollOver(round: number, setup: Setup = {}, before: (t: ReturnType<typeof table>) => unknown = () => {}) {
  const t = table({ turn: 'M', step: 'end', ...setup })
  t.state.round = round
  before(t)
  await t.send('M', 'endTurn')
  return t
}

it('CN-37/AC-03: sang vòng 10 rồng tặng mỗi người 100, một dòng nhật ký; vòng 11 thì không', async () => {
  const t = await rollOver(9)
  expect([t.state.round, t.state.turn, t.K.credits, t.M.credits]).toEqual([10, 'K', 2100, 2100])
  expect(t.state.log.map((e) => [e.from, e.to, e.amount, e.reason])).toEqual([['', '', 100, 'spray']])
  const quiet = await rollOver(10)
  expect([quiet.K.credits, quiet.M.credits, quiet.state.log.length]).toEqual([2000, 2000, 0])
})

it('CN-37/AC-16: rồng vừa phun nước thì bot chờ diễn xong mới tung', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = await rollOver(9, {}, (x) => (x.K.bot = true))
  const later = clockOf(t.room)
  expect([t.state.turn, t.state.turnStep]).toEqual(['K', 'roll'])
  dice(1, 2)
  await later(10_000)
  expect(t.K.position).toBe(0)
  await later(1_200)
  expect(t.K.position).toBe(3)
})

it('CN-37/AC-06: nợ tới hạn đúng vòng rồng phun thì được tặng trước, trả nợ sau', async () => {
  const t = await rollOver(9, { K: { credits: 200 } }, (x) => x.state.loans.push(new LoanState({ id: 'l0', lender: 'M', borrower: 'K', amount: 240, due: 10, tile: -1, extended: false })))
  expect([t.K.credits, t.M.credits, t.state.turnStep, t.state.loans.length]).toEqual([60, 2340, 'roll', 0])
})

// ---------- CN-38 chuyện bất ngờ trong ván ----------

const offer = (amount: number) => ({ amount })
/** Bàn ba người mà Mực đi cuối, để Mực hết lượt là sang vòng. */
const songInside = (t: ReturnType<typeof table>, credits = 2000) => {
  withSong(t, credits)
  t.state.order.splice(0, 3, 'K', 'S', 'M')
}

it('CN-38/AC-12: sang vòng 6 rồng đòi cống, cả bàn chọn xong mới lật và mới được đi; đang chọn thì không ai biết ai góp bao nhiêu', async () => {
  const t = await rollOver(5)
  expect([t.state.turnStep, t.state.turn, [...t.state.tribute.seats]]).toEqual(['tribute', 'K', ['K', 'M']])
  expect(await t.send('K', 'roll')).toEqual(refused('must-offer'))
  expect(await t.send('M', 'offerTribute', offer(40))).toEqual(ok)
  expect([[...t.state.tribute.chosen], t.M.credits, t.state.lastTribute.seq]).toEqual([['M'], 2000, 0])
  expect(JSON.stringify(t.state.toJSON())).not.toContain('offers')
  expect(saved.at(-1)!.save.offers).toEqual({ M: 40 })
  expect(await t.send('K', 'offerTribute', offer(40))).toEqual(ok)
  expect([t.K.credits, t.M.credits, t.state.turnStep, t.state.tribute.seats.length]).toEqual([1960, 1960, 'roll', 0])
  expect(t.state.lastTribute.toJSON()).toMatchObject({ need: 80, total: 80, victim: '', seats: ['K', 'M'], gave: [40, 40] })
  expect(t.state.log.map((e) => [e.from, e.amount, e.reason])).toEqual([['K', 40, 'tribute'], ['M', 40, 'tribute']])
  expect([t.K.given, t.M.given]).toEqual([40, 40])
})

it('CN-38/AC-13: bốn nhà góp thiếu 160 thì ai góp nấy mất, người góp ít nhất trả đủ 160', async () => {
  const t = await rollOver(5, {}, (x) => {
    withSong(x)
    x.state.players.set('L', newPlayer({ name: 'Lua', character: '', connected: true }))
    x.state.players.get('L')!.credits = 2000
    x.state.order.splice(0, 3, 'K', 'S', 'L', 'M')
  })
  const send = t.send as (who: string, type: string, extra: object) => Promise<CommandResult>
  for (const [who, amount] of [['K', 40], ['M', 40], ['L', 40], ['S', 0]] as const) await send(who, 'offerTribute', offer(amount))
  expect([...t.state.players.values()].map((p) => p.credits)).toEqual([1960, 1960, 1840, 1960])
  expect(t.state.log.map((e) => [e.from, e.amount, e.reason])).toEqual([['K', 40, 'tribute'], ['M', 40, 'tribute'], ['S', 160, 'snatch'], ['L', 40, 'tribute']])
})

it('CN-38/AC-14: nhà không đủ 40 thì được tha; chọn hai lần, chọn số lạ, quá túi thì bị từ chối', async () => {
  const t = await rollOver(5, { K: { credits: 70 } }, (x) => songInside(x, 39))
  expect([...t.state.tribute.seats]).toEqual(['K', 'M'])
  const send = t.send as (who: string, type: string, extra: object) => Promise<CommandResult>
  expect(await send('S', 'offerTribute', offer(0))).toEqual(refused('no-tribute'))
  expect(await t.send('K', 'offerTribute', offer(80))).toEqual(refused('not-enough-credits'))
  expect(await t.send('K', 'offerTribute', offer(50))).toEqual(refused('bad-command'))
  expect(await t.send('K', 'offerTribute', offer(40))).toEqual(ok)
  expect(await t.send('K', 'offerTribute', offer(0))).toEqual(refused('already-offered'))
})

it('CN-38/AC-15: rồng lên rồi còn đủ 30 giây, hết giờ thì ai chưa chọn tính là góp đủ phần; bot cũng vậy', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = await rollOver(5)
  // 4 giây đầu các máy còn diễn rồng chui lên giữa hồ.
  expect(t.state.turnMs).toBe(34_000)
  await t.send('K', 'offerTribute', offer(80))
  const { stateVersion } = t.state
  await clockOf(t.room)(33_800)
  expect(t.state.turnStep).toBe('tribute')
  await clockOf(t.room)(300)
  expect([t.K.credits, t.M.credits, t.state.turnStep, t.state.stateVersion, t.M.idle]).toEqual([1920, 1960, 'roll', stateVersion + 1, false])

  const b = await rollOver(5, {}, (x) => (x.M.bot = true))
  await b.send('K', 'offerTribute', offer(40))
  await clockOf(b.room)(6_600)
  expect([b.K.credits, b.M.credits]).toEqual([1960, 1960])

  // Vòng 30 rồng phun nước trước rồi mới đòi.
  expect((await rollOver(29, {}, (x) => (x.state.isle = 'broken'))).state.turnMs).toBe(36_500)
})

it('CN-38/AC-16: người đang phải góp bỏ cuộc thì các nhà còn lại góp tiếp, kể cả khi người đó mở vòng', async () => {
  const t = await rollOver(5, {}, (x) => songInside(x))
  await t.send('M', 'offerTribute', offer(40))
  expect(await t.send('K', 'surrender')).toEqual(ok)
  expect([t.state.turnStep, t.state.turn, [...t.state.tribute.seats]]).toEqual(['tribute', 'S', ['M', 'S']])
  const send = t.send as (who: string, type: string, extra: object) => Promise<CommandResult>
  await send('S', 'offerTribute', offer(40))
  expect([t.state.turnStep, t.M.credits, t.state.players.get('S')!.credits]).toEqual(['roll', 1960, 1960])
})

it('CN-38/AC-30: vòng 42 thuê ×5 thì phần cống là 400; nhận 0, 400, 800, không nhận số của vòng trước; hết giờ tính góp 400', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = await rollOver(41, {}, (x) => {
    x.state.isle = 'broken'
    songInside(x, 399)
  })
  expect([...t.state.tribute.seats]).toEqual(['K', 'M'])
  expect(await t.send('K', 'offerTribute', offer(100))).toEqual(refused('bad-command'))
  expect(await t.send('K', 'offerTribute', offer(800))).toEqual(ok)
  await clockOf(t.room)(34_100)
  expect([t.K.credits, t.M.credits, t.state.lastTribute.need]).toEqual([1200, 1600, 800])
})

it('CN-38/AC-17: hết vòng trộm chạy, móc 20 CR của quân trên đường vào bao; người ở tù thì không mất', async () => {
  const t = await rollOver(3, { K: { position: 8 }, M: { position: 10, signalLost: true } }, (x) => {
    Object.assign(x.state.thief, { tile: 2, bag: 50, back: 0 })
    vi.spyOn(GameRoom, 'random').mockReturnValueOnce(0)
  })
  expect(t.state.thief.toJSON()).toEqual({ tile: 12, bag: 70, back: 0 })
  expect([t.K.credits, t.M.credits]).toEqual([1980, 2000])
  expect(t.state.log.map((e) => [e.from, e.amount, e.reason, e.tile])).toEqual([['', 0, 'thief', 12], ['K', 20, 'rob', -1]])
})

it('CN-38/AC-18: tung trúng ô tên trộm thì lấy cả bao, hắn vắng 3 vòng; đi ngang thì không', async () => {
  const t = table({ K: { position: 5 } })
  t.state.round = 6
  Object.assign(t.state.thief, { tile: 10, bag: 130, back: 0 })
  dice(3, 4)
  await t.send('K', 'roll')
  expect([t.K.position, t.K.credits, t.state.thief.tile]).toEqual([12, 2000, 10])
  const u = table({ K: { position: 5 } })
  u.state.round = 6
  Object.assign(u.state.thief, { tile: 12, bag: 130, back: 0 })
  dice(3, 4)
  await u.send('K', 'roll')
  expect([u.K.credits, u.K.busted, u.state.turnStep]).toEqual([2130, 1, 'buy'])
  expect(u.state.thief.toJSON()).toEqual({ tile: -1, bag: 0, back: 10 })
})

it('CN-38/AC-19: vali nằm trên đường đi thì nhặt được, tiền vào túi trước khi xử lý ô', async () => {
  const t = table({ K: { position: 0, credits: 0 }, owners: { 6: 'M' } })
  t.state.drift = 4
  // Hai mặt xúc xắc, rồi món trong vali.
  vi.spyOn(GameRoom, 'random').mockReturnValueOnce(0.1).mockReturnValueOnce(0.7).mockReturnValueOnce(0.3)
  await t.send('K', 'roll')
  expect([t.K.position, t.K.credits, t.M.credits, t.state.drift]).toEqual([6, 24, 2006, -1])
  expect(t.state.lastLuck).toMatchObject({ kind: 'drift', player: 'K', item: '1' })
  expect(t.state.log.map((e) => [e.reason, e.amount])).toEqual([['drift', 30], ['rent', 6]])
})

it('CN-38/AC-33: vali ra Thẻ thông hành thì vào tay, thùng gạch thì thêm một cấp nhà, ổ kiến thì mất 20; vòng 42 tiền nhân 5', async () => {
  // Hai mặt xúc xắc 1 và 5, rồi món trong vali.
  const open = async (x: number, more: Parameters<typeof table>[0] = {}, round = 12) => {
    const t = table({ K: { position: 0, credits: 100 }, owners: { 1: 'K' }, ...more })
    t.state.drift = 4
    t.state.round = round
    vi.spyOn(GameRoom, 'random').mockReturnValueOnce(0.1).mockReturnValueOnce(0.7).mockReturnValueOnce(x)
    await t.send('K', 'roll')
    return t
  }
  const pass = await open(0.8)
  expect([[...pass.K.cards], pass.K.credits]).toEqual([['hen-xui-6'], 100])
  const brick = await open(0.86)
  expect([brick.state.levels.get('1'), brick.K.credits, brick.state.lastLuck.tile]).toEqual([1, 100, 1])
  const ants = await open(0.93)
  expect([ants.K.credits, ants.state.log.map((e) => [e.from, e.to, e.amount, e.reason])]).toEqual([80, [['K', '', 20, 'drift']]])
  expect((await open(0.77, {}, 42)).K.credits).toBe(1100)
})

it('CN-38/AC-34: vali ra Vảy Rồng thì đỡ luôn lần trả thuê ở ô vừa tới; tới ô không phải trả thì giữ lại', async () => {
  const open = async (owners: Record<number, 'K' | 'M'>) => {
    const t = table({ K: { position: 0, credits: 100 }, owners })
    t.state.drift = 4
    t.state.round = 12
    vi.spyOn(GameRoom, 'random').mockReturnValueOnce(0.1).mockReturnValueOnce(0.7).mockReturnValueOnce(0.999)
    await t.send('K', 'roll')
    return t
  }
  const used = await open({ 1: 'K', 6: 'M' })
  expect([used.K.credits, used.K.scale, used.state.turnStep]).toEqual([100, false, 'end'])
  expect(used.state.log.map((e) => e.reason)).toEqual(['drift', 'shield'])
  const kept = await open({ 1: 'K' })
  expect([kept.K.credits, kept.K.scale, kept.state.lastLuck.item]).toEqual([100, true, '9'])
})

it('CN-38/AC-20: vòng 13 báo bão, vòng 14 giật một cấp của hai ô cao nhất cạnh đó', async () => {
  const t = await rollOver(12, { owners: { 1: 'K', 3: 'M', 6: 'K' }, levels: { 1: 1, 3: 3, 6: 5 } })
  expect([t.state.storm, t.state.log.at(-1)!.reason]).toEqual([0, 'storm-warn'])
  Object.assign(t.state, { turn: 'M', turnStep: 'end' })
  await t.send('M', 'endTurn')
  expect([t.state.storm, Object.fromEntries(t.state.levels.entries())]).toEqual([-1, { 1: 1, 3: 2, 6: 4 }])
  expect(t.state.log.filter((e) => e.reason === 'storm').map((e) => [e.from, e.tile])).toEqual([['K', 6], ['M', 3]])
})

it('CN-38/AC-21: vòng 7 người ít của nhất được dúi một lá cho tiền; vòng 8 sóng đánh vali vào bờ', async () => {
  const t = await rollOver(6, { M: { credits: 300 } })
  const card = CARDS[t.state.lastLuck.item]!.effect as { amount: number }
  expect([t.K.credits, t.M.credits]).toEqual([2000, 300 + card.amount])
  expect(t.state.log.at(-1)).toMatchObject({ to: 'M', amount: card.amount, reason: 'kin' })
  Object.assign(t.state, { turn: 'M', turnStep: 'end' })
  await t.send('M', 'endTurn')
  expect(t.state.drift).toBeGreaterThan(0)
  expect(t.state.log.at(-1)).toMatchObject({ reason: 'drift-in', tile: t.state.drift })
})

// ---------- CN-21 chống phá ----------

it('CN-21/AC-15: mã lệnh giả làm mã của máy chủ thì bị từ chối, hẹn giờ của ván không bị chặn', async () => {
  const t = table()
  for (const commandId of ['timer:trade:t1', 'join:K', 'drop:M:12', 'a b', 'x'.repeat(65), '']) {
    expect(await t.send('K', 'surrender', { commandId })).toEqual(refused('bad-command'))
  }
  expect(t.state.phase).toBe('playing')
  expect(await t.send('K', 'surrender', { commandId: crypto.randomUUID() })).toEqual(ok)
})

it('CN-21/AC-16: tên không phải chữ, hay chèn ký tự ẩn, không làm hỏng phòng', async () => {
  const { game, room, state } = open('lobby')
  const join = (id: string, name: unknown) => game.onJoin({ sessionId: id, auth: { uid: id }, send: () => {} } as never, { name } as never)
  await join('A', ['x', { y: 1 }])
  await join('B', '  \u202EKính\u200B\n  ')
  await room.queue
  expect([state.players.get('A')?.name, state.players.get('B')?.name]).toEqual(['Ẩn danh', 'Kính'])
  expect([...room.accounts.keys()].sort()).toEqual([...state.players.keys()].sort())
})

it('CN-21/AC-17: mỗi kết nối tối đa 20 tin một giây; xúc xắc và bộ bài lấy số ngẫu nhiên an toàn', () => {
  expect(new GameRoom().maxMessagesPerSecond).toBe(20)
  const guess = vi.spyOn(Math, 'random')
  const rolls = Array.from({ length: 6000 }, () => 1 + Math.floor(GameRoom.random() * 6))
  expect(guess).not.toHaveBeenCalled()
  for (const face of [1, 2, 3, 4, 5, 6]) expect(Math.abs(rolls.filter((r) => r === face).length - 1000)).toBeLessThan(200)
})

// ---------- CN-39 đảo vỡ bốn ----------

const lines = (t: { state: GameState }) => t.state.log.map((e) => [e.from, e.to, e.amount, e.reason, e.tile])
/** Mực kết thúc lượt cuối của vòng `round`: sang vòng kế. */
async function toRound(round: number, s: Setup, isle: 'broken' | 'sky' | 'tet' | '' = '', flood = -1) {
  const t = table({ turn: 'M', step: 'end', ...s })
  t.state.round = round
  t.state.isle = isle
  t.state.flood = flood
  expect(await t.send('M', 'endTurn')).toEqual(ok)
  return t
}
function onRift(s: Setup = {}) {
  const t = table(s)
  t.state.isle = 'broken'
  t.state.round = 21
  return t
}

it('CN-39/AC-10: vòng 20 rồng nổi giận; vòng 21 đảo vỡ, nhà cao nhất của mỗi người mất một cấp, không ai mất tiền', async () => {
  const angry = await toRound(19, {})
  expect([angry.state.isle, lines(angry).map((l) => l[3])]).toEqual(['', ['anger', 'spray']])
  const t = await toRound(20, { owners: { 1: 'K', 3: 'K', 6: 'M' }, levels: { 1: 2, 3: 5, 6: 1 } })
  expect([t.state.isle, t.state.turnStep]).toEqual(['', 'isle'])
  expect(await t.send('K', 'pickIsle', { isle: 'broken' })).toEqual(ok)
  expect([t.state.isle, t.K.credits, t.M.credits, t.state.turnStep]).toEqual(['broken', 2000, 2000, 'roll'])
  expect(Object.fromEntries(t.state.levels.entries())).toEqual({ 1: 2, 3: 4 })
  expect(lines(t)).toEqual([['', '', 0, 'sink', -1], ['K', '', 0, 'quake', 3], ['M', '', 0, 'quake', 6]])
  expect(t.state.turnMs).toBe(64_000)
  expect((await toRound(24, {}, 'broken')).state.log.some((e) => e.reason === 'sink')).toBe(false)
})

it('CN-39/AC-11: rồng thưởng thì ai ở khe lùi ba ô mà vẫn được thưởng; người ở đất liền đứng yên', async () => {
  const t = await toRound(24, { K: { position: 42 }, M: { position: 16 } }, 'broken')
  expect([t.K.position, t.M.position, t.K.credits, t.M.credits]).toEqual([13, 16, 2100, 2100])
  expect(lines(t)).toEqual([['', '', 100, 'spray', -1], ['K', '', 0, 'wave', 13]])
})

it('CN-39/AC-12: rồng đòi cống thì ai ở khe cũng lùi ba ô và vẫn phải góp', async () => {
  const t = await toRound(23, { K: { position: 41 }, M: { position: 47 } }, 'broken')
  expect([t.K.position, t.M.position, t.state.turnStep, [...t.state.tribute.seats]]).toEqual([4, 34, 'tribute', ['K', 'M']])
})

it('CN-39/AC-26: rồng tới ở vòng 45 thì một mảnh ngập, không thưởng hay đòi thì nước đứng yên, vòng 60 rút hẳn', async () => {
  const t = await toRound(44, {}, 'broken')
  const { flood } = t.state
  expect(flood).toBeGreaterThanOrEqual(0)
  expect(lines(t)).toContainEqual(['', '', 0, 'flood', (flood * 10 + 36) % 40])
  const dry = await toRound(38, {}, 'broken')
  expect([dry.state.round, dry.state.flood]).toEqual([39, -1])
  const ebb = await toRound(59, {}, 'broken', 2)
  expect(ebb.state.flood).toBe(-1)
  expect(lines(ebb)).toContainEqual(['', '', 0, 'ebb', -1])
  const still = await toRound(45, {}, 'broken', 2)
  expect([still.state.round, still.state.flood]).toEqual([46, 2])
  const sky = await toRound(44, {}, 'sky')
  expect(sky.state.flood).toBe(-1)
})

it('CN-39/AC-27: dừng ở ô ngập thì khỏi trả thuê, không hỏi mua lại, Vảy Rồng giữ nguyên; mảnh khô vẫn trả', async () => {
  const land = async (flood: number) => {
    const t = onRift({ K: { position: 36 }, owners: { 39: 'M' } })
    t.state.flood = flood
    t.K.scale = flood === 0
    dice(1, 2)
    expect(await t.send('K', 'roll')).toEqual(ok)
    return t
  }
  const wet = await land(0)
  expect([wet.K.position, wet.K.credits, wet.M.credits, wet.K.scale, wet.state.turnStep, wet.state.lastRent.cut]).toEqual([39, 2000, 2000, true, 'end', 'flood'])
  expect(lines(wet)).toEqual([['K', 'M', 0, 'free', 39]])
  const dry = await land(1)
  expect([dry.K.credits, dry.state.lastRent.cut]).toEqual([1950, ''])
})

it('CN-39/AC-28: bản lưu từ trước khi có nước dâng mở ra thì chưa mảnh nào ngập', () => {
  const old = structuredClone(onRift({ K: { position: 1 } }).state.toJSON()) as GameSnapshot
  delete (old as Partial<GameSnapshot>).flood
  expect(stateFromSnapshot(old).flood).toBe(-1)
})

it('CN-39/AC-13: Vảy Rồng đỡ một lần trả thuê, lần sau trả như thường', async () => {
  const t = onRift({ K: { position: 36 }, owners: { 39: 'M' } })
  t.K.scale = true
  dice(1, 2)
  expect(await t.send('K', 'roll')).toEqual(ok)
  expect([t.K.position, t.K.scale, t.K.credits, t.M.credits, t.state.turnStep]).toEqual([39, false, 2000, 2000, 'end'])
  expect(lines(t)).toEqual([['K', 'M', 0, 'shield', 39]])
  t.K.position = 36
  t.state.turnStep = 'roll'
  dice(1, 2)
  expect(await t.send('K', 'roll')).toEqual(ok)
  expect(t.K.credits).toBe(1950)
})

it('CN-39/AC-14: Kho Báu được 100, Miệng Rồng mất 80, Ngọc Rồng tung thêm, Xoáy Nước cuốn đi rồi làm theo ô đó', async () => {
  const at = async (position: number, a: number, b: number, more: number[] = []) => {
    const t = onRift({ K: { position }, owners: { 39: 'M' } })
    dice(a, b)
    for (const x of more) vi.mocked(GameRoom.random).mockReturnValueOnce(x)
    expect(await t.send('K', 'roll')).toEqual(ok)
    vi.restoreAllMocks()
    return t
  }
  const treasure = await at(14, 1, 2)
  expect([treasure.K.position, treasure.K.credits, treasure.state.turnStep]).toEqual([43, 1920, 'end'])
  const maw = await at(13, 1, 2)
  expect([maw.K.position, maw.K.credits, maw.state.turnStep]).toEqual([42, 2100, 'end'])
  const pearl = await at(33, 1, 2)
  expect([pearl.K.position, pearl.state.turnStep]).toEqual([46, 'roll'])
  const whirl = await at(4, 1, 2, [0.999])
  expect([whirl.K.position, whirl.K.credits, whirl.state.lastRent.rent]).toEqual([39, 1950, 50])
  const scale = await at(3, 1, 2)
  expect([scale.K.position, scale.K.scale, scale.state.turnStep]).toEqual([40, true, 'end'])
})

it('CN-39/AC-15: Hơi Rồng thổi người được chọn lùi ba ô; Đổi Thuyền đổi chỗ hai người; không ai trả thuê', async () => {
  const blow = onRift({ step: 'blow', K: { position: 44 }, M: { position: 2 }, owners: { 39: 'K' } })
  expect(await blow.send('K', 'roll')).toEqual(refused('must-point'))
  expect(await blow.send('K', 'pointAt', { to: 'K' })).toEqual(refused('bad-target'))
  expect(await blow.send('K', 'pointAt', { to: 'M' })).toEqual(ok)
  expect([blow.K.position, blow.M.position, blow.M.credits, blow.state.turnStep]).toEqual([44, 39, 2000, 'end'])
  const swap = onRift({ step: 'swap', K: { position: 45 }, M: { position: 39 }, owners: { 39: 'M' } })
  expect(await swap.send('K', 'pointAt', { to: 'M' })).toEqual(ok)
  expect([swap.K.position, swap.M.position, swap.K.credits, swap.state.turnStep]).toEqual([39, 45, 2000, 'end'])
  const jailed = onRift({ K: { position: 24 }, M: { position: 10, signalLost: true } })
  dice(1, 2)
  expect(await jailed.send('K', 'roll')).toEqual(ok)
  expect([jailed.K.position, jailed.state.turnStep]).toEqual([45, 'end'])
})

it('CN-39/AC-16: Cưỡi Rồng tới ô chọn, qua ô 00 có lương, ô trống thì được mua; ô 30 thì không cho', async () => {
  const t = onRift({ step: 'ride', K: { position: 47 } })
  expect(await t.send('K', 'roll')).toEqual(refused('must-ride'))
  expect(await t.send('K', 'rideTo', { tile: 30 })).toEqual(refused('bad-target'))
  expect(await t.send('K', 'rideTo', { tile: 1.5 })).toEqual(refused('bad-command'))
  expect(await t.send('K', 'rideTo', { tile: 1 })).toEqual(ok)
  expect([t.K.position, t.K.credits, t.state.turnStep]).toEqual([1, 2250, 'buy'])
  const near = onRift({ step: 'ride', K: { position: 47 } })
  expect(await near.send('K', 'rideTo', { tile: 39 })).toEqual(ok)
  expect([near.K.position, near.K.credits, near.state.turnStep]).toEqual([39, 2000, 'buy'])
})

// ---------- CN-40 ma cháy túi ----------

/** Bàn ba người, Song (S) đã cháy túi ở vòng 5 và chưa ám ai. */
function haunted(s: Setup = {}) {
  const t = table(s)
  const S = newPlayer({ name: 'Song', character: '', connected: true })
  Object.assign(S, { credits: 0, bankrupt: true, outBy: 'bankrupt', outRound: 5, position: 20 })
  t.state.players.set('S', S)
  t.room.accounts.set('S', 'dev:Song')
  t.state.round = 5
  return { ...t, S, haunt: (tile: unknown, who = 'S') => t.send(who as 'K', 'haunt', { tile }) }
}

it('CN-40/AC-04: ma dời chỗ lúc nào cũng được, mỗi vòng một lần, lượt của người đang chơi giữ nguyên', async () => {
  const t = haunted({ step: 'buy', K: { position: 6 } })
  expect(await t.haunt(12)).toEqual(ok)
  expect(await t.haunt(20)).toEqual(refused('already-haunted'))
  expect([t.S.haunt, t.state.turn, t.state.turnStep]).toEqual([12, 'K', 'buy'])
  t.state.round = 6
  expect(await t.haunt(20)).toEqual(ok)
  expect(t.S.haunt).toBe(20)
})

it('CN-40/AC-05: người còn chơi, người bỏ cuộc không ám được; ô 10, ô 30, ô ma khác đứng, ô khe thì từ chối', async () => {
  const t = haunted()
  expect(await t.haunt(12, 'M')).toEqual(refused('not-ghost'))
  t.S.outBy = 'surrender'
  expect(await t.haunt(12)).toEqual(refused('not-ghost'))
  t.S.outBy = 'bankrupt'
  Object.assign(t.M, { bankrupt: true, outBy: 'bankrupt', haunt: 12 })
  for (const tile of [10, 30, 12]) expect(await t.haunt(tile)).toEqual(refused('bad-target'))
  t.S.haunt = 14
  expect(await t.haunt(14)).toEqual(refused('bad-target'))
  for (const tile of [40, -1, '5']) expect(await t.haunt(tile)).toEqual(refused('bad-command'))
})

it('CN-40/AC-06: dừng ở ô sát ma thì rơi 20 CR cho người nghèo nhất, rồi mới trả thuê', async () => {
  const t = haunted({ K: { position: 3, credits: 1000 }, M: { credits: 500 }, owners: { 6: 'M' } })
  t.S.haunt = 5
  dice(1, 2)
  expect(await t.send('K', 'roll')).toEqual(ok)
  const rent = t.state.lastRent.paid
  expect(rent).toBeGreaterThan(0)
  expect([t.K.credits, t.M.credits, t.S.credits, t.S.scares]).toEqual([980 - rent, 520 + rent, 0, 1])
  expect(t.state.log.slice(-2).map((e) => [e.from, e.to, e.reason])).toEqual([['K', 'M', 'scare'], ['K', 'M', 'rent']])
  expect(t.state.lastScare).toMatchObject({ seq: t.state.stateVersion, ghost: 'S', victim: 'K', to: 'M', amount: 20, tile: 6 })
})

it('CN-40/AC-07: ghé ô 10 thì ma ở ô 9 không hù được', async () => {
  const t = haunted({ K: { position: 7, credits: 1000 } })
  t.S.haunt = 9
  dice(1, 2)
  expect(await t.send('K', 'roll')).toEqual(ok)
  expect([t.K.position, t.K.credits, t.S.scares]).toEqual([10, 1000, 0])
})

it('CN-40/AC-11: bản lưu từ trước khi có ma: người đã phá sản vào lại là ma, chưa ám ai', () => {
  const t = haunted()
  const old = structuredClone(t.state.toJSON()) as GameSnapshot
  for (const p of Object.values(old.players)) for (const field of ['haunt', 'hauntRound', 'scares'] as const) delete (p as Partial<typeof p>)[field]
  delete (old as Partial<GameSnapshot>).lastScare
  const back = stateFromSnapshot(old)
  expect(back.players.get('S')).toMatchObject({ outBy: 'bankrupt', haunt: -1, hauntRound: 0, scares: 0 })
  expect(back.lastScare.seq).toBe(0)
})

// ---------- CN-41 đảo bay thánh quang ----------

/** Bàn đang bay, chưa vào vòng nào có chuyện: trứng chưa nở, cạnh 0. */
function onSky(s: Setup = {}, sky: Partial<{ hatched: number; side: number; home: number; eclipse: number; last: number; cracks: number }> = {}) {
  const t = table(s)
  t.state.isle = 'sky'
  t.state.round = 25
  Object.assign(t.state.sky, sky)
  return t
}
const inSky = (t: { state: GameState }) => t.state.log.map((e) => [e.from, e.to, e.amount, e.reason, e.tile])

it('CN-41/AC-04: vòng 21 cả bàn chờ chủ phòng; người khác chọn bị từ chối; chọn bay lên thì nhà giữ nguyên, trộm và bão biến mất', async () => {
  const t = await toRound(20, { owners: { 1: 'K' }, levels: { 1: 5 } })
  expect([t.state.turnStep, t.state.turnMs]).toEqual(['isle', 20_000])
  t.state.thief.tile = 7
  t.state.storm = 2
  expect(await t.send('K', 'roll')).toEqual(refused('must-wait-isle'))
  expect(await t.send('M', 'pickIsle', { isle: 'sky' })).toEqual(refused('not-host'))
  expect(await t.send('K', 'pickIsle', { isle: 'nuoc' })).toEqual(refused('bad-command'))
  expect(await t.send('K', 'pickIsle', { isle: 'sky' })).toEqual(ok)
  expect([t.state.isle, t.state.turnStep, t.state.turn, t.state.levels.get('1'), t.state.thief.tile, t.state.storm]).toEqual(['sky', 'roll', 'K', 5, -1, -1])
  expect(inSky(t)).toEqual([['', '', 0, 'lift', -1]])
  expect(t.state.turnMs).toBe(79_000)
  expect(await t.send('K', 'pickIsle', { isle: 'broken' })).toEqual(refused('no-isle'))
})

it('CN-41/AC-05: chủ phòng không chọn trong 20 giây thì máy chọn ngẫu nhiên, ván chạy tiếp', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  for (const [x, isle] of [[0.2, 'broken'], [0.5, 'sky'], [0.8, 'tet']] as const) {
    const t = await toRound(20, {})
    vi.spyOn(GameRoom, 'random').mockReturnValue(x)
    vi.setSystemTime(Date.now() + 21_000)
    t.room.clock.tick()
    await t.room.queue
    expect([t.state.isle, t.state.turnStep]).toEqual([isle, 'roll'])
    vi.restoreAllMocks()
  }
})

it('CN-41/AC-06: trên trời sang vòng không có trộm, không báo bão, không bão đánh nhà', async () => {
  const t = await toRound(27, { owners: { 1: 'K', 3: 'K' }, levels: { 1: 5, 3: 5 } }, 'sky')
  t.state.thief.back = 0
  t.state.turn = 'M'
  t.state.turnStep = 'end'
  for (let round = 28; round < 44; round++) {
    t.state.turn = 'M'
    t.state.turnStep = 'end'
    await t.send('M', 'endTurn')
  }
  expect([t.state.storm, t.state.thief.tile, t.state.levels.get('1'), t.state.levels.get('3')]).toEqual([-1, -1, 5, 5])
  expect(t.state.log.some((e) => ['storm', 'steal', 'thief', 'warn'].includes(e.reason))).toBe(false)
})

it('CN-41/AC-07: mỗi lần rồng mẹ thưởng hay đòi cống thì trứng nứt một vết, vết thứ ba thì nở; dưới biển thì không', async () => {
  const t = await toRound(23, {}, 'sky')
  expect([t.state.round, t.state.sky.cracks, t.state.sky.hatched, inSky(t).filter((l) => l[3] === 'crack').length]).toEqual([24, 1, 0, 1])
  t.state.sky.cracks = 2
  t.state.round = 29
  t.state.turn = 'M'
  t.state.turnStep = 'end'
  await t.send('M', 'endTurn')
  expect([t.state.sky.cracks, t.state.sky.hatched]).toEqual([3, 30])
  expect(inSky(t).some((l) => l[3] === 'hatch')).toBe(true)
  expect((await toRound(24, {}, 'broken')).state.sky.cracks).toBe(0)
})

it('CN-41/AC-24: tới vòng 60 rồng mẹ thưởng xong thì thôi chúc phúc, về nhà mình không còn 200', async () => {
  const t = onSky({ turn: 'M', step: 'end', K: { position: 3 }, owners: { 6: 'K' } }, { hatched: 30, side: 0 })
  t.state.round = 58
  await t.send('M', 'endTurn')
  expect([t.state.round, t.state.sky.side]).toEqual([59, 0])
  t.state.turn = 'M'
  t.state.turnStep = 'end'
  await t.send('M', 'endTurn')
  expect([t.state.round, t.state.sky.side]).toEqual([60, -1])
  t.state.turn = 'K'
  t.state.turnStep = 'roll'
  t.K.position = 3
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.K.position).toBe(6)
  expect(inSky(t).some((l) => l[3] === 'bless')).toBe(false)
})

it('CN-41/AC-08: nở rồi thì mỗi vòng rồng con lấy 50 của mỗi người, thiếu thì lấy hết; vòng 40 đậu lên một nhà', async () => {
  const t = await toRound(31, { M: { credits: 30 } }, 'sky')
  t.state.sky.hatched = 30
  t.state.round = 31
  t.state.turn = 'M'
  t.state.turnStep = 'end'
  t.K.credits = 2000
  t.M.credits = 30
  await t.send('M', 'endTurn')
  expect([t.K.credits, t.M.credits]).toEqual([1950, 0])
  const grown = onSky({ turn: 'M', step: 'end', owners: { 6: 'K' }, levels: { 6: 2 } }, { hatched: 30 })
  grown.state.round = 39
  await grown.send('M', 'endTurn')
  expect([grown.state.sky.home, grown.K.credits]).toEqual([6, 2500])
  expect(inSky(grown).some((l) => l[3] === 'perch' && l[4] === 6)).toBe(true)
})

it('CN-41/AC-09: về nhà mình trên cạnh rồng nhìn thì được 200; vào nhà người khác ở đó thì trả nửa', async () => {
  const mine = onSky({ K: { position: 3 }, owners: { 6: 'K' } }, { hatched: 24, side: 0 })
  dice(1, 2)
  await mine.send('K', 'roll')
  expect([mine.K.credits, mine.state.turnStep]).toEqual([2200, 'build'])
  const theirs = onSky({ K: { position: 3 }, owners: { 6: 'M' }, levels: { 6: 3 } }, { hatched: 24, side: 0 })
  dice(1, 2)
  await theirs.send('K', 'roll')
  const full = onSky({ K: { position: 3 }, owners: { 6: 'M' }, levels: { 6: 3 } }, { hatched: 24, side: 1 })
  dice(1, 2)
  await full.send('K', 'roll')
  expect(full.state.lastRent.cut).toBe('')
  expect([theirs.state.lastRent.rent, theirs.state.lastRent.cut]).toEqual([Math.ceil(full.state.lastRent.rent / 2), 'bless'])
  expect(2000 - theirs.K.credits).toBe(theirs.state.lastRent.rent)
})

it('CN-41/AC-10: rồng con đậu thì khỏi trả, vảy và thẻ giữ nguyên, không hỏi mua lại; thẻ Nửa Thuê dùng một lần', async () => {
  const perch = onSky({ K: { position: 3 }, owners: { 6: 'M' }, levels: { 6: 3 } }, { hatched: 24, side: 1, home: 6 })
  Object.assign(perch.K, { half: true, scale: true })
  dice(1, 2)
  await perch.send('K', 'roll')
  expect([perch.K.credits, perch.K.half, perch.K.scale, perch.state.turnStep]).toEqual([2000, true, true, 'end'])
  expect(inSky(perch)).toEqual([['K', 'M', 0, 'free', 6]])
  const card = onSky({ K: { position: 3 }, owners: { 6: 'M' }, levels: { 6: 3 } })
  card.K.half = true
  dice(1, 2)
  await card.send('K', 'roll')
  expect([card.state.lastRent.cut, card.K.half]).toEqual(['card', false])
  expect(2000 - card.K.credits).toBe(card.state.lastRent.rent)
  expect(card.M.credits).toBe(2000 + card.state.lastRent.rent)
})

it('CN-41/AC-11: ô mây: Đào Tiên thêm nhà, Sét Trời bớt nhà, Gió Lành đưa cả bàn, Tòa Sen đỡ cống, Gương Thần đưa tới ô trước', async () => {
  const at = async (position: number, a: number, b: number, s: Setup = {}, sky = {}) => {
    const t = onSky({ ...s, K: { position, ...s.K } }, sky)
    dice(a, b)
    expect(await t.send('K', 'roll')).toEqual(ok)
    vi.restoreAllMocks()
    return t
  }
  const peach = await at(37, 2, 3, { owners: { 1: 'K', 39: 'K' }, levels: { 1: 1 } })
  expect([peach.K.position, peach.state.levels.get('1'), peach.state.turnStep]).toEqual([48, 2, 'end'])
  const thunder = await at(27, 1, 2, { owners: { 39: 'M' }, levels: { 39: 4 } })
  expect([thunder.K.position, thunder.state.levels.get('39')]).toEqual([53, 3])
  const wind = await at(18, 1, 1, { M: { position: 33 } })
  expect([wind.K.position, wind.M.position, wind.state.turnStep]).toEqual([21, 36, 'roll'])
  const pardon = await at(37, 1, 2)
  expect([pardon.K.position, pardon.K.pardon]).toEqual([55, true])
  const mirror = await at(29, 1, 2, {}, { last: 14 })
  expect([mirror.K.position, mirror.state.turnStep]).toEqual([14, 'buy'])
})

it('CN-41/AC-12: Chuông Trời đòi tiền mừng của người đang đứng trên đất mình, họ thiếu thì trả hết chứ không nợ; Khóa Xích khóa hai vòng', async () => {
  const bell = onSky({ K: { position: 8 }, M: { position: 39, credits: 10 }, owners: { 39: 'K' }, levels: { 39: 5 } })
  dice(1, 3)
  await bell.send('K', 'roll')
  expect([bell.K.position, bell.K.credits, bell.M.credits, bell.state.turnStep, bell.state.debt.debtor]).toEqual([50, 2010, 0, 'end', ''])
  const rich = onSky({ K: { position: 8 }, M: { position: 39, credits: 3000 }, owners: { 39: 'K' }, levels: { 39: 5 } })
  rich.state.round = 40
  Object.assign(rich.M, { scale: true, half: true })
  dice(1, 3)
  await rich.send('K', 'roll')
  // Khách sạn đắt nhất ở vòng 40 mà chỉ mất 500; Vảy Rồng và thẻ Nửa Thuê còn nguyên.
  expect([rich.K.credits, rich.M.credits, rich.M.scale, rich.M.half]).toEqual([2500, 2500, true, true])
  expect(rich.state.log.at(-1)).toMatchObject({ reason: 'rent', from: 'M', to: 'K', amount: 500, tile: 50 })
  const lock = onSky({ K: { position: 7 }, owners: { 39: 'M', 1: 'K' } })
  dice(1, 2)
  await lock.send('K', 'roll')
  expect([lock.K.position, lock.state.turnStep]).toEqual([49, 'lock'])
  expect(await lock.send('K', 'pickTile', { tile: 1 })).toEqual(refused('bad-target'))
  expect(await lock.send('K', 'pickTile', { tile: 39 })).toEqual(ok)
  expect([lock.state.sky.locks.get('39'), lock.state.turnStep]).toEqual([27, 'end'])
  lock.state.turnStep = 'roll'
  lock.K.position = 36
  dice(1, 2)
  await lock.send('K', 'roll')
  expect([lock.K.position, lock.K.credits, lock.state.lastRent.cut]).toEqual([39, 2000, 'lock'])
})

it('CN-41/AC-13: tới bến thì được hỏi lên vòng sen; lên thì đứng ở sen, lượt sau đi trong vòng, hết vòng thì xuống lại bến đó', async () => {
  const t = onSky({ K: { position: 2 }, owners: { 5: 'K' } })
  dice(1, 2)
  await t.send('K', 'roll')
  if (t.state.turnStep === 'build') await t.send('K', 'skipBuild')
  expect([t.K.position, t.state.turnStep]).toEqual([5, 'climb'])
  expect(await t.send('K', 'endTurn')).toEqual(refused('must-decide'))
  expect(await t.send('K', 'climb', { up: true })).toEqual(ok)
  expect([t.K.position, t.K.ringFrom, t.K.ringLeft, t.state.turnStep]).toEqual([59, 5, 12, 'end'])
  t.state.turnStep = 'roll'
  dice(1, 2)
  await t.send('K', 'roll')
  expect([t.K.position, t.K.ringLeft, t.K.half]).toEqual([62, 9, true])
  t.state.turnStep = 'roll'
  dice(4, 5)
  await t.send('K', 'roll')
  expect([t.K.position, t.K.ringFrom, t.state.turnStep === 'climb']).toEqual([5, -1, false])
  const stay = onSky({ K: { position: 2 }, step: 'climb' })
  stay.K.position = 5
  expect(await stay.send('K', 'climb', { up: false })).toEqual(ok)
  expect([stay.K.position, stay.state.turnStep]).toEqual([5, 'end'])
})

it('CN-41/AC-14: Sao Băng kéo người ta về nhà mình trả tiền mừng; Thang Xuống chọn bến; Nguyệt Thực cả vòng trả nửa', async () => {
  const ring = (position: number, s: Setup = {}) => {
    const t = onSky({ ...s, K: { position } })
    Object.assign(t.K, { ringFrom: 25, ringLeft: 12 })
    return t
  }
  const pull = ring(60, { owners: { 39: 'K' }, levels: { 39: 2 }, M: { position: 61 } })
  Object.assign(pull.M, { ringFrom: 5, ringLeft: 9 })
  dice(1, 2)
  await pull.send('K', 'roll')
  expect([pull.K.position, pull.state.turnStep]).toEqual([63, 'comet'])
  expect(await pull.send('K', 'endTurn')).toEqual(refused('must-point'))
  expect(await pull.send('K', 'pointAt', { to: 'M' })).toEqual(ok)
  expect([pull.M.position, pull.M.ringFrom, pull.state.turnStep]).toEqual([39, -1, 'end'])
  expect([pull.K.credits, pull.M.credits]).toEqual([2100, 1900])
  const ladder = ring(58)
  dice(1, 2)
  await ladder.send('K', 'roll')
  expect([ladder.K.position, ladder.state.turnStep]).toEqual([61, 'ladder'])
  expect(await ladder.send('K', 'pickTile', { tile: 6 })).toEqual(refused('bad-target'))
  expect(await ladder.send('K', 'pickTile', { tile: 35 })).toEqual(ok)
  expect([ladder.K.position, ladder.K.ringFrom, ladder.state.turnStep]).toEqual([35, -1, 'buy'])
  const eclipse = ring(56)
  dice(1, 2)
  await eclipse.send('K', 'roll')
  expect([eclipse.K.position, eclipse.state.sky.eclipse]).toEqual([59, 25])
})

it('CN-41/AC-15: có Cầu Vồng thì lượt sau tự chọn 2 đến 12 ô thay cho tung', async () => {
  const t = onSky({ turn: 'M', step: 'end', K: { position: 1 } })
  t.K.rainbow = true
  await t.send('M', 'endTurn')
  expect(t.state.turnStep).toBe('steer')
  expect(await t.send('K', 'roll')).toEqual(refused('must-steer'))
  expect(await t.send('K', 'steer', { steps: 13 })).toEqual(refused('bad-command'))
  expect(await t.send('K', 'steer', { steps: 5 })).toEqual(ok)
  expect([t.K.position, t.K.rainbow, t.state.turnStep]).toEqual([6, false, 'buy'])
})

it('CN-41/AC-16: bản lưu cũ ghi đảo đã vỡ thì mở lại vẫn là đảo vỡ; Tòa Sen đỡ một lần đòi cống', async () => {
  const old = structuredClone(table().state.toJSON()) as unknown as Record<string, unknown>
  delete old.isle
  delete old.sky
  old.broken = true
  const back = stateFromSnapshot(old as unknown as GameSnapshot)
  expect([back.isle, back.sky.home, back.sky.last]).toEqual(['broken', -1, -1])
  const t = onSky({ turn: 'M', step: 'end' })
  t.state.round = 23
  t.K.pardon = true
  await t.send('M', 'endTurn')
  expect([t.K.pardon, t.state.turnStep]).toEqual([false, 'roll'])
  expect(inSky(t)).toContainEqual(['K', '', 0, 'pardoned', -1])
})

describe('CN-42: map Tết', () => {
  it('CN-42/AC-02: chủ phòng chọn Tết: đất, nhà, quân, vali giữ nguyên, trộm và tin bão mất, 55 giây', async () => {
    const t = await toRound(20, { K: { position: 4 }, owners: { 1: 'K' }, levels: { 1: 5 } })
    t.state.thief.tile = 9
    t.state.storm = 2
    t.state.drift = 7
    expect(await t.send('K', 'pickIsle', { isle: 'tet' })).toEqual(ok)
    expect([t.state.isle, t.state.turnStep, t.K.position, t.state.levels.get('1'), t.state.owners.get('1')]).toEqual(['tet', 'roll', 4, 5, 'K'])
    expect([t.state.thief.tile, t.state.storm, t.state.drift]).toEqual([-1, -1, 7])
    expect(lines(t)).toEqual([['', '', 0, 'tet', -1]])
    expect(t.state.turnMs).toBe(55_000)
  })

  /** Map Tết, sang vòng `round`; `S` đã cháy túi, còn 300 CR để thấy ai đụng vào. */
  async function day(round: number, s: Setup = {}) {
    const t = table(s)
    const S = newPlayer({ name: 'Lua', character: '', connected: true })
    Object.assign(S, { credits: 300, bankrupt: true, outBy: 'bankrupt', outRound: 5, position: 20 })
    t.state.players.set('S', S)
    t.state.isle = 'tet'
    t.state.round = round - 1
    await next(t)
    return { ...t, S }
  }
  async function next(t: ReturnType<typeof table>) {
    t.state.turn = 'M'
    t.state.turnStep = 'end'
    expect(await t.send('M', 'endTurn')).toEqual(ok)
  }
  const only = (t: { state: GameState }, reason: string) => lines(t).filter((l) => l[3] === reason)

  it('CN-42/AC-05: vòng 22 mỗi người còn chơi góp 50, thiếu thì góp số đang có, không nợ', async () => {
    const t = await day(22, { K: { credits: 1000 }, M: { credits: 30 } })
    expect([t.K.credits, t.M.credits, t.S.credits]).toEqual([950, 0, 300])
    expect(only(t, 'lanterns')).toEqual([['K', '', 50, 'lanterns', -1], ['M', '', 30, 'lanterns', -1]])
    expect([t.state.debt.debtor, t.state.turnStep]).toEqual(['', 'roll'])
    await next(t)
    expect(only(t, 'lanterns')).toHaveLength(2)
  })

  it('CN-42/AC-06: vòng 23 mỗi người còn chơi được 500, một lần', async () => {
    const t = await day(23)
    expect([t.K.credits, t.M.credits, t.S.credits]).toEqual([2500, 2500, 300])
    expect(only(t, 'new-year')).toEqual([['', '', 500, 'new-year', -1]])
    await next(t)
    expect(only(t, 'new-year')).toHaveLength(1)
  })

  it('CN-42/AC-07: đi hết chữ U được 250 rồi dâng lễ 50', async () => {
    const t = table({ K: { position: 39, credits: 100 } })
    t.state.isle = 'tet'
    t.state.round = 25
    dice(1, 2)
    expect(await t.send('K', 'roll')).toEqual(ok)
    expect([t.K.position, t.K.credits]).toEqual([2, 300])
    expect(lines(t)).toEqual([['', 'K', 250, 'salary', -1], ['K', '', 50, 'offering', -1]])
  })

  it('CN-42/AC-08: có lương thì có dâng lễ; lùi qua ô 00 và map khác thì không', async () => {
    const paid = (t: { state: GameState }) => [only(t, 'salary').length, only(t, 'offering').length]
    const card = drawing('hen-xui-5', 33, { K: { credits: 100 } })
    card.state.isle = 'tet'
    await card.send('K', 'pickCard', { index: 0 })
    expect([card.K.position, card.K.credits, ...paid(card)]).toEqual([0, 300, 1, 1])
    const exact = table({ K: { position: 37 } })
    exact.state.isle = 'tet'
    dice(1, 2)
    await exact.send('K', 'roll')
    expect([exact.K.position, ...paid(exact)]).toEqual([0, 1, 1])
    // Bàn thật không có ô nào lùi qua được ô 00: đặt lá lùi vào bộ của ô 02.
    const back = drawing('hen-xui-1', 2)
    back.room.decks.henXui.pile.unshift('troi-oi-7')
    back.state.isle = 'tet'
    await back.send('K', 'pickCard', { index: 0 })
    expect([back.K.position, ...paid(back)]).toEqual([39, 0, 0])
    const other = table({ K: { position: 39 } })
    other.state.isle = 'broken'
    dice(1, 2)
    await other.send('K', 'roll')
    expect(paid(other)).toEqual([1, 0])
  })

  it('CN-42/AC-09: từ vòng 24 chủ nhà mừng lân 20, thiếu thì mừng số đang có, thuê không đổi', async () => {
    const home: Setup = { owners: { 6: 'M' }, levels: { 6: 1 }, K: { position: 3 }, M: { credits: 12 } }
    expect(only(await day(23, home), 'lion')).toEqual([])
    vi.spyOn(GameRoom, 'random').mockReturnValue(0)
    const t = await day(24, home)
    expect(only(t, 'lion')).toEqual([['M', '', 12, 'lion', 6]])
    expect([t.M.credits, t.state.debt.debtor]).toEqual([0, ''])
    vi.restoreAllMocks()
    const had = t.K.credits
    dice(1, 2)
    await t.send('K', 'roll')
    const { rent } = rentOf({ tile: 6, owners: { 6: 'M' }, levels: { 6: 1 }, round: 24, diceTotal: 3 })!
    expect([t.K.position, t.K.credits, t.M.credits]).toEqual([6, had - rent, rent])
  })

  it('CN-42/AC-10: chưa có nhà thì lân ở sân, không ai mất tiền; có nhà thì đúng một ô, chủ ô đó mừng 20', async () => {
    expect(only(await day(25, { owners: { 1: 'K' } }), 'lion')).toEqual([])
    const owners = { 1: 'K', 3: 'K', 6: 'M' } as const
    for (const [x, tile] of [[0, 1], [0.5, 3], [0.99, 6]] as const) {
      vi.spyOn(GameRoom, 'random').mockReturnValue(x)
      const t = await day(25, { owners, levels: { 1: 1, 3: 5, 6: 2 } })
      vi.restoreAllMocks()
      expect(only(t, 'lion')).toEqual([[owners[tile], '', 20, 'lion', tile]])
    }
  })

  it('CN-42/AC-11: từ vòng 24 mỗi vòng đúng một người còn chơi được lì xì 50', async () => {
    const t = await day(23)
    expect(only(t, 'lucky')).toEqual([])
    for (const n of [1, 2]) {
      const before = t.K.credits + t.M.credits
      await next(t)
      expect(only(t, 'lucky')).toHaveLength(n)
      expect(t.K.credits + t.M.credits - before).toBe(50)
      expect(['K', 'M']).toContain(only(t, 'lucky')[n - 1]![1])
    }
    expect(t.S.credits).toBe(300)
  })

  it('CN-42/AC-12: không rồng, trộm, bão, không ai phải góp cống; vẫn có bà con thương và ma', async () => {
    const lots = [1, 3, 6, 8, 9, 11, 13, 14, 16, 18, 19, 21, 23, 24, 26, 27, 29, 31, 32, 34, 37, 39]
    const t = await day(22, { K: { credits: 9000 }, owners: Object.fromEntries(lots.map((id) => [id, 'K'])), levels: Object.fromEntries(lots.map((id) => [id, 3])) })
    t.state.thief.back = 0
    const kin: number[] = []
    const seen = new Set<string>()
    while (t.state.round < 60) {
      const last = t.state.log.at(-1)?.seq ?? 0
      await next(t)
      expect(t.state.turnStep).toBe('roll')
      const fresh = t.state.log.filter((e) => e.seq > last).map((e) => e.reason)
      fresh.forEach((reason) => seen.add(reason))
      if (fresh.includes('kin')) kin.push(t.state.round)
    }
    expect(['spray', 'tribute', 'snatch', 'thief', 'rob', 'storm-warn', 'storm'].filter((x) => seen.has(x))).toEqual([])
    expect(kin).toEqual([27, 37, 47, 57])

    const g = table({ K: { position: 37 } })
    const S = newPlayer({ name: 'Lua', character: '', connected: true })
    Object.assign(S, { bankrupt: true, outBy: 'bankrupt', haunt: 39 })
    g.state.players.set('S', S)
    g.state.isle = 'tet'
    dice(1, 2)
    await g.send('K', 'roll')
    expect(only(g, 'scare').map((l) => [l[0], l[1], l[4]])).toEqual([['K', 'M', 0]])
  })

  it('CN-42/AC-25: người mở vòng 23 có thêm 8 giây xem pháo hoa; vòng 25, 30 không phải chờ rồng', async () => {
    expect((await day(23)).state.turnMs).toBe(53_000)
    for (const round of [25, 30]) {
      const { state } = await day(round)
      expect([state.turnStep, state.turnMs]).toEqual(['roll', 45_000])
    }
  })
})
