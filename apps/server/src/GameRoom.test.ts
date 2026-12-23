import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { CommandResult } from '@benden/protocol'
import { GameRoom } from './GameRoom'
import { createVerifier } from './auth'
import type { SaveData } from './save'
import { newPlayer } from './lobby'
import type { AfterDebt, GameState } from './state'
import { MemoryStore } from './store'

/**
 * Phòng thật, hai người Kính (K) và Mực (M) đang chơi, dựng thẳng tình huống rồi gửi lệnh qua `messages`.
 * Không mở cổng mạng: phần kết nối do e2e kiểm.
 */
type Inner = {
  state: GameState
  queue: Promise<void>
  deck: { pile: string[]; used: string[] }
  afterDebt: AfterDebt | null
  accounts: Map<string, string>
  messages: Record<string, (client: unknown, payload: unknown) => void>
  clock: { tick(): void }
}
type Setup = {
  /** Mã ô → chủ. */
  owners?: Record<number, 'K' | 'M'>
  levels?: Record<number, number>
  mortgaged?: number[]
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
    state.players.get(id)!.credits = 1500
    room.accounts.set(id, `dev:${name}`)
  }
  state.order.push('K', 'M')
  state.phase = phase
  state.turn = 'K'
  state.turnStep = 'roll'
  state.round = 1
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
  for (const t of s.mortgaged ?? []) state.mortgaged.set(String(t), true)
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
  vi.spyOn(Math, 'random').mockReturnValueOnce((a - 0.5) / 6).mockReturnValueOnce((b - 0.5) / 6)
}

const refused = (reason: string) => expect.objectContaining({ ok: false, reason })
const ok = expect.objectContaining({ ok: true })
const side = (tiles: number[] = [], credits = 0, cards: string[] = []) => ({ tiles, credits, cards })
const market = { 1: 'K', 2: 'K', 4: 'K' } as const
const upper = { 19: 'K', 21: 'K', 23: 'K' } as const
const upperM = { 19: 'M', 21: 'M', 23: 'M' } as const

// ---------- CN-02 lượt ----------

it('CN-02/AC-14: người tới lượt mất kết nối thì người khác vẫn không tung thay, bước giữ nguyên', async () => {
  const t = table({ turn: 'M', step: 'buy', M: { position: 23 } })
  t.M.connected = false
  expect(await t.send('K', 'roll')).toEqual(refused('not-your-turn'))
  expect([t.state.turn, t.state.turnStep]).toEqual(['M', 'buy'])
})

// ---------- CN-03 mua lô ----------

it('CN-03/AC-02: không đủ CR thì mua bị từ chối, vẫn ở bước buy', async () => {
  const t = table({ K: { credits: 50, position: 23 }, step: 'buy' })
  expect(await t.send('K', 'buy')).toEqual(refused('not-enough-credits'))
  expect(t.state.turnStep).toBe('buy')
  expect(t.K.credits).toBe(50)
})

// ---------- CN-05 xây ----------

it.each([
  ['CN-05/AC-05: xây không đều', { owners: market, levels: { 1: 1 } }, 1, 'uneven'],
  ['CN-05/AC-06: thiếu lô trong khu', { owners: { 1: 'K', 2: 'K' } }, 1, 'need-district'],
  ['CN-05/AC-07: không đủ CR xây Thượng Tầng', { owners: upper, K: { credits: 100 } }, 19, 'not-enough-credits'],
  ['CN-05/AC-11: lô của người khác', { owners: { 1: 'M', 2: 'M', 4: 'M' } }, 1, 'not-owner'],
  ['CN-05/AC-11: lô vô chủ', {}, 1, 'not-owner'],
  ['CN-05/AC-11: ô phà', { owners: { 6: 'K' } }, 6, 'not-a-lot'],
  ['CN-05/AC-12: đang chờ mua', { owners: market, step: 'buy' }, 1, 'must-decide'],
  ['CN-05/AC-12: đang đấu giá', { owners: market, step: 'auction' }, 1, 'auction-running'],
  ['CN-08/AC-15: khu có lô thế chấp', { owners: { 5: 'K', 7: 'K', 8: 'K' }, mortgaged: [8] }, 5, 'mortgaged'],
] as [string, Setup, number, string][])('%s thì build trả %4$s', async (_name, setup, tile, reason) => {
  const t = table(setup)
  const before = t.K.credits
  expect(await t.send('K', 'build', { tile })).toEqual(refused(reason))
  expect(t.K.credits).toBe(before)
})

it('CN-05/AC-08: kho hết nhà, hết khách sạn', async () => {
  const t = table({ owners: market })
  t.state.bank.houses = 0
  expect(await t.send('K', 'build', { tile: 1 })).toEqual(refused('no-houses'))
  for (const tile of ['1', '2', '4']) t.state.levels.set(tile, 4)
  t.state.bank.hotels = 0
  expect(await t.send('K', 'build', { tile: 1 })).toEqual(refused('no-hotels'))
})

it('CN-05/AC-15: lô có nhà thu theo bảng nhà, không gấp đôi', async () => {
  const t = table({ owners: { 1: 'M', 2: 'M', 4: 'M' }, levels: { 1: 1 }, K: { position: 20 } })
  dice(2, 3)
  await t.send('K', 'roll')
  expect(t.K.position).toBe(1)
  expect(t.M.credits).toBe(1510)
  expect(t.state.lastRent).toMatchObject({ rent: 10, paid: 10, doubled: false, level: 1 })
})

// ---------- CN-06 Mất tín hiệu ----------

it('CN-06/AC-07: đi ngang ô 09 bằng số đôi thì không Mất tín hiệu, được tung tiếp', async () => {
  const t = table({ K: { position: 3 } })
  dice(3, 3)
  await t.send('K', 'roll')
  expect(t.K).toMatchObject({ position: 9, signalLost: false })
  expect(t.state.turnStep).toBe('roll')
})

it('CN-06/AC-09: vào ô 09 bằng đôi lần thứ ba, lượt sau tung là lần thử 1/3', async () => {
  const t = table({ K: { position: 10, doubles: 2 } })
  dice(2, 2)
  await t.send('K', 'roll')
  expect(t.K).toMatchObject({ position: 9, signalLost: true, signalTries: 0 })
  expect(await t.send('K', 'endTurn')).toEqual(ok)
  t.state.turn = 'K'
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.K).toMatchObject({ position: 9, signalLost: true, signalTries: 1 })
  expect(t.state.turnStep).toBe('end')
})

it('CN-06/AC-10, CN-06/AC-11: trả phí ra khi thiếu CR, khi không Mất tín hiệu', async () => {
  const t = table({ K: { credits: 40, position: 9, signalLost: true } })
  expect(await t.send('K', 'payJail')).toEqual(refused('not-enough-credits'))
  expect(t.K).toMatchObject({ credits: 40, signalLost: true })
  t.K.signalLost = false
  expect(await t.send('K', 'payJail')).toEqual(refused('not-signal-lost'))
})

it('CN-06/AC-16: chủ đang Mất tín hiệu vẫn thu thuê', async () => {
  const t = table({ owners: { 2: 'K' }, K: { signalLost: true, position: 9 }, M: { position: 23 }, turn: 'M' })
  dice(1, 2)
  await t.send('M', 'roll')
  expect(t.M.position).toBe(2)
  expect(t.K.credits).toBe(1504)
})

it('CN-06/AC-17: đang Mất tín hiệu vẫn xây được', async () => {
  const t = table({ owners: market, K: { signalLost: true, position: 9 } })
  expect(await t.send('K', 'build', { tile: 1 })).toEqual(ok)
  expect(t.state.levels.get('1')).toBe(1)
  expect(t.K.signalLost).toBe(true)
})

// ---------- CN-07 thẻ ----------

it('CN-07/AC-13: dùng Thẻ thông hành sau khi tung trượt, hay khi đang chờ mua', async () => {
  const t = table({ K: { signalLost: true, signalTries: 1, position: 9, cards: ['pass-1'] }, step: 'end' })
  expect(await t.send('K', 'useCard', { cardId: 'pass-1' })).toEqual(refused('must-end-turn'))
  t.state.turnStep = 'buy'
  expect(await t.send('K', 'useCard', { cardId: 'pass-1' })).toEqual(refused('must-decide'))
  expect([...t.K.cards]).toEqual(['pass-1'])
})

it('CN-07/AC-17: xáo lại chỉ gồm 4 lá đã dùng, không có thẻ đang giữ', async () => {
  const four = ['courier-1', 'courier-2', 'maintenance-1', 'maintenance-2']
  const t = table({ K: { position: 9, cards: ['pass-1'] }, M: { cards: ['pass-2'] } })
  t.room.deck = { pile: [], used: [...four] }
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.K.position).toBe(12)
  expect(four).toContain(t.state.lastCard.card)
  expect([...t.room.deck.pile, ...t.room.deck.used].sort()).toEqual(four)
  expect(t.room.deck.used).toEqual([t.state.lastCard.card])
})

// ---------- CN-08 trả nợ, thế chấp, phá sản ----------

const middle = { 5: 'K', 7: 'K', 8: 'K' } as const

it.each([
  ['CN-08/AC-11: thế chấp khi khu còn nhà', { owners: middle, levels: { 5: 1 } }, 'mortgage', 7, 'has-buildings'],
  ['CN-08/AC-12: bán không đều', { owners: middle, levels: { 5: 2, 7: 2, 8: 1 } }, 'sellBuilding', 8, 'uneven'],
  ['CN-08/AC-13: bán ở lô không có nhà', { owners: market }, 'sellBuilding', 1, 'no-building'],
  ['CN-08/AC-14: thế chấp hai lần', { owners: { 8: 'K' }, mortgaged: [8] }, 'mortgage', 8, 'already-mortgaged'],
  ['CN-08/AC-14: chuộc lô chưa thế chấp', { owners: { 8: 'K' } }, 'unmortgage', 8, 'not-mortgaged'],
  ['CN-08/AC-14: chuộc thiếu CR', { owners: { 8: 'K' }, mortgaged: [8], K: { credits: 50 } }, 'unmortgage', 8, 'not-enough-credits'],
  ['CN-08/AC-19: thế chấp ô của người khác', { owners: { 8: 'M' } }, 'mortgage', 8, 'not-owner'],
  ['CN-08/AC-20: thế chấp khi đang chờ mua', { owners: { 8: 'K' }, step: 'buy' }, 'mortgage', 8, 'must-decide'],
  ['CN-08/AC-20: thế chấp khi đang đấu giá', { owners: { 8: 'K' }, step: 'auction' }, 'mortgage', 8, 'auction-running'],
] as [string, Setup, string, number, string][])('%s', async (_name, setup, type, tile, reason) => {
  const t = table(setup)
  const before = t.K.credits
  expect(await t.send('K', type, { tile })).toEqual(refused(reason))
  expect(t.K.credits).toBe(before)
})

it.each(['mortgage', 'sellBuilding', 'unmortgage'])('CN-08/AC-18: ngoài lượt gửi %s bị từ chối', async (type) => {
  const t = table({ owners: { 8: 'M' } })
  expect(await t.send('M', type, { tile: 8 })).toEqual(refused('not-your-turn'))
})

it('CN-08/AC-21: thiếu Phí hạ tầng thì nợ ngân hàng, thế chấp đủ thì tự trả', async () => {
  const t = table({ owners: { 8: 'K' }, K: { credits: 40, position: 12 } })
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.state.turnStep).toBe('debt')
  expect(t.state.debt).toMatchObject({ debtor: 'K', creditor: '', amount: 100, reason: 'fee' })
  await t.send('K', 'mortgage', { tile: 8 })
  expect(t.K.credits).toBe(0)
  expect(t.state.debt.debtor).toBe('')
  expect(t.state.turnStep).toBe('end')
})

it('CN-08/AC-23: trượt lần ba mà thiếu 50 CR thì nợ, quân đã đi, trả xong mới xử lý ô', async () => {
  const t = table({ owners: { 8: 'K' }, K: { credits: 30, position: 9, signalLost: true, signalTries: 2 } })
  dice(2, 5)
  await t.send('K', 'roll')
  expect(t.K).toMatchObject({ position: 16, credits: 30, signalLost: false })
  expect(t.state.debt).toMatchObject({ debtor: 'K', creditor: '', amount: 50, reason: 'signal' })
  await t.send('K', 'mortgage', { tile: 8 })
  expect(t.K.credits).toBe(40)
  expect(t.state.turnStep).toBe('buy')
})

it('CN-08/AC-24: ra đôi rồi mắc nợ thuê, trả xong vẫn được tung tiếp', async () => {
  const t = table({ owners: { ...upperM, 8: 'K' }, K: { credits: 10, position: 19 } })
  dice(2, 2)
  await t.send('K', 'roll')
  expect(t.state.debt).toMatchObject({ debtor: 'K', creditor: 'M', amount: 44, reason: 'rent' })
  await t.send('K', 'mortgage', { tile: 8 })
  expect([t.K.credits, t.M.credits]).toEqual([26, 1544])
  expect(t.state.turnStep).toBe('roll')
})

it('CN-08/AC-26: phá sản vì nợ người chơi thì ô vẫn thế chấp sang chủ nợ, thẻ về cuối bộ', async () => {
  const t = table({ owners: { ...upperM, 8: 'K' }, mortgaged: [8], K: { credits: 10, position: 20, cards: ['pass-1'] } })
  t.room.deck = { pile: ['courier-1'], used: ['courier-2'] }
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.K.bankrupt).toBe(true)
  expect(t.state.owners.get('8')).toBe('M')
  expect(t.state.mortgaged.get('8')).toBe(true)
  expect(t.room.deck).toEqual({ pile: ['courier-1'], used: ['courier-2', 'pass-1'] })
})

it('CN-08/AC-28: gửi lại cùng mã lệnh thì nhận kết quả cũ, chỉ cộng một lần', async () => {
  const t = table({ owners: { 8: 'K' } })
  expect(await t.send('K', 'mortgage', { tile: 8, commandId: 'same' })).toEqual({ commandId: 'same', ok: true })
  expect(await t.send('K', 'mortgage', { tile: 8, commandId: 'same' })).toEqual({ commandId: 'same', ok: true, duplicate: true })
  expect(t.K.credits).toBe(1560)
})

it('CN-08/AC-29: bán khách sạn khi kho không đủ 4 nhà thì về cấp 0', async () => {
  const t = table({ owners: upper, levels: { 19: 4, 21: 4, 23: 5 } })
  t.state.bank.houses = 2
  t.state.bank.hotels = 3
  expect(await t.send('K', 'sellBuilding', { tile: 23 })).toEqual(ok)
  expect(t.state.levels.get('23') ?? 0).toBe(0)
  expect(t.K.credits).toBe(1800)
  expect(t.state.bank).toMatchObject({ houses: 2, hotels: 4 })
})

// ---------- CN-09 giao dịch ----------

it('CN-09/AC-09: gửi đề nghị khi đang chờ mua, đang đấu giá', async () => {
  const t = table({ owners: { 6: 'K' }, step: 'buy' })
  const offer = { to: 'M', give: side([6]), get: side([], 20) }
  expect(await t.send('K', 'proposeTrade', offer)).toEqual(refused('must-decide'))
  t.state.turnStep = 'auction'
  expect(await t.send('K', 'proposeTrade', offer)).toEqual(refused('auction-running'))
})

it('CN-09/AC-15: giao dịch lúc đang nợ, đủ CR thì tự trả nợ', async () => {
  const t = table({ owners: { ...upperM, 6: 'K' }, K: { credits: 30, position: 20 } })
  dice(1, 2)
  await t.send('K', 'roll')
  expect(t.state.debt).toMatchObject({ creditor: 'M', amount: 44 })
  expect(await t.send('K', 'proposeTrade', { to: 'M', give: side([6]), get: side([], 20) })).toEqual(ok)
  expect(await t.send('M', 'acceptTrade', { tradeId: t.state.trade.id })).toEqual(ok)
  expect([t.K.credits, t.M.credits]).toEqual([6, 1524])
  expect(t.state.owners.get('6')).toBe('M')
  expect(t.state.debt.debtor).toBe('')
})

it('CN-09/AC-18: tài sản đổi trước lúc đồng ý thì đề nghị bị bỏ, không gì đổi', async () => {
  const t = table({ owners: { 6: 'K' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side([6]), get: side([], 20) })
  const { id } = t.state.trade
  t.state.owners.delete('6')
  expect(await t.send('M', 'acceptTrade', { tradeId: id })).toEqual(refused('trade-invalid'))
  expect([t.K.credits, t.M.credits]).toEqual([1500, 1500])
  expect(t.state.owners.has('6')).toBe(false)
  expect(t.state.trade.id).toBe('')
  expect(t.state.lastTrade.result).toBe('invalid')
})

// ---------- CN-10 lưu ván ----------

it('CN-10/AC-09: khôi phục khi đề nghị đang chờ thì còn đủ 30 giây, vẫn đồng ý được', async () => {
  const t = table({ owners: { 6: 'K' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side([6]), get: side([], 20) })
  const { save } = saved.at(-1)!
  save.state.trade.deadline = Date.now() - 60_000
  const back = new GameRoom()
  const room = back as unknown as Inner
  await back.onCreate({ restore: save })
  expect(room.state.trade.deadline - Date.now()).toBeGreaterThan(29_000)
  expect(await sender(room)('M', 'acceptTrade', { tradeId: room.state.trade.id })).toEqual(ok)
  expect(room.state.owners.get('6')).toBe('M')
})

it('CN-10/AC-10: đề nghị và đấu giá hết giờ cũng được lưu', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const later = async (room: Inner, ms: number) => {
    room.clock.tick()
    vi.advanceTimersByTime(ms)
    room.clock.tick()
    await room.queue
  }
  const t = table({ owners: { 6: 'K' } })
  await t.send('K', 'proposeTrade', { to: 'M', give: side([6]), get: side([], 20) })
  await later(t.room, 31_000)
  expect(saved.at(-1)!.commandId).toMatch(/^timer:trade:/)
  expect(saved.at(-1)!.save.state.lastTrade.result).toBe('expired')

  const a = table({ K: { position: 23 }, step: 'buy' })
  await a.send('K', 'decline')
  await a.send('K', 'bid', { auctionId: a.state.auction.id, amount: 70 })
  await later(a.room, 21_000)
  expect(saved.at(-1)!.commandId).toMatch(/^timer:auction:/)
  expect(saved.at(-1)!.save.state.owners['23']).toBe('K')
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
    const { game } = open()
    for (const options of [{}, { name: 'Kinh' }]) {
      await expect(game.onAuth({} as never, options, {} as never)).rejects.toMatchObject({ code: 4401, message: 'auth-failed' })
    }
  } finally {
    GameRoom.verifier = old
  }
})

it('CN-11/AC-12: tài khoản khác đặt trùng tên không lấy được ghế', async () => {
  const old = GameRoom.verifier
  GameRoom.verifier = { dev: false, verify: async () => ({ uid: 'tom' }) }
  try {
    const { game } = open()
    await expect(game.onAuth({} as never, { name: 'Kinh' }, {} as never)).rejects.toMatchObject({ message: 'no-seat' })
  } finally {
    GameRoom.verifier = old
  }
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

it('CN-19/AC-13: bot tung xong thì chờ các máy xóc và đi hết rồi mới làm việc kế tiếp', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'performance'] })
  const t = table({ step: 'end', owners: { 19: 'M' }, M: { position: 16 } })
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
