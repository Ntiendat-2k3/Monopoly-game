import { createServer } from 'node:http'
import { matchMaker } from 'colyseus'
import { deckOf, type Decks } from '@benden/rules'
import { GameRoom as Room, type GameRoom } from './GameRoom'
import { LoanState, LogState, type GameState } from './state'

/**
 * Máy chủ cho Playwright: như `index.ts`, thêm cổng 2568 để dựng sẵn tình huống của một ván thay vì tung tới khi gặp.
 * Chỉ chạy bằng `pnpm --filter @benden/server e2e`; bản thật chạy `index.ts`, không có cổng này.
 */
await import('./index')
// Bài thử đứng lâu ở một bước: đồng hồ lượt không được chen vào (CN-28 kiểm bằng Vitest).
Room.turnMs = 600_000
Room.idleTurnMs = 600_000

/** Tên người chơi thay cho mã ghế; `players`, `owners`, `levels` ghi đè đúng các mục có ghi. */
export type Stage = {
  players?: Record<string, Record<string, unknown>>
  owners?: Record<string, string>
  levels?: Record<string, number>
  order?: string[]
  log?: Record<string, unknown>[]
  loans?: Record<string, unknown>[]
  [field: string]: unknown
}

function apply(state: GameState, stage: Stage) {
  const { players = {}, owners, levels, order, log = [], loans = [], ...rest } = stage
  const seatOf = (name: unknown) => (typeof name === 'string' ? ([...state.players.entries()].find(([, p]) => p.name === name)?.[0] ?? name) : name)
  const put = (target: object, values: object) => {
    for (const [k, v] of Object.entries(values)) (target as Record<string, unknown>)[k] = seatOf(v)
  }
  for (const [name, values] of Object.entries(players)) put(state.players.get(seatOf(name) as string)!, values)
  if (order) {
    if (state.order.length) state.order.clear()
    state.order.push(...order.map((n) => seatOf(n) as string))
  }
  if (owners) {
    state.owners.clear()
    for (const [tile, name] of Object.entries(owners)) state.owners.set(tile, seatOf(name) as string)
  }
  if (levels) {
    state.levels.clear()
    for (const [tile, level] of Object.entries(levels)) state.levels.set(tile, level)
  }
  for (const line of log) {
    const entry = new LogState({ seq: (state.log[state.log.length - 1]?.seq ?? 0) + 1, from: '', to: '', amount: 0, reason: '', tile: -1 })
    put(entry, line)
    state.log.push(entry)
  }
  for (const l of loans) {
    const entry = new LoanState({ id: '', lender: '', borrower: '', amount: 0, due: 0, tile: -1, extended: false })
    put(entry, l)
    state.loans.push(entry)
  }
  // Trộm chạy ngẫu nhiên sẽ làm lệch số tiền của bài khác: bài nào cần thì tự đặt `thief`.
  if (!rest.thief && state.thief.tile < 0) state.thief.back = 9999
  for (const [k, v] of Object.entries(rest)) {
    if (v && typeof v === 'object') put(state[k as 'debt'], v)
    else put(state, { [k]: v })
  }
  state.stateVersion++
}

createServer((req, res) => {
  let body = ''
  req.on('data', (part) => (body += part))
  req.on('end', () => {
    const { room: id, card, ...stage } = JSON.parse(body) as Stage & { room: string; card?: string }
    const room = matchMaker.getLocalRoomById(id) as GameRoom | undefined
    if (!room) return void res.writeHead(404).end()
    if (card) {
      // Lá trên cùng của bộ, để bài thử biết trước sẽ lật trúng gì.
      const { decks } = room as unknown as { decks: Decks }
      const deck = decks[deckOf(card) === 'hen-xui' ? 'henXui' : 'troiOi']
      deck.pile = [card, ...deck.pile.filter((c) => c !== card)]
    }
    apply(room.state, stage)
    room.broadcastPatch()
    res.end()
  })
}).listen(2568, '127.0.0.1')
