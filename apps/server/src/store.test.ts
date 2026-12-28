import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import pg from 'pg'
import { newGameState } from './state'
import { encodeSave, type SaveData } from './save'
import { PgStore } from './store'

const url = process.env.DATABASE_URL

/** Bản lưu nhỏ của ván `gameId` ở `stateVersion`, giai đoạn `phase`. */
function saveOf(gameId: string, stateVersion: number, phase = 'playing', credits = 0): SaveData {
  const state = newGameState()
  state.stateVersion = stateVersion
  state.phase = phase
  state.lastFee.fee = credits
  return encodeSave({ gameId, state, decks: { henXui: { pile: [], used: [] }, troiOi: { pile: [], used: [] } }, afterDebt: null, rollAgainAfterDecision: false, mayClimb: false, offers: new Map(), accounts: new Map() })
}

/** Mã ván riêng cho mỗi lần chạy, để test không đụng dữ liệu cũ. */
const run = `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

describe.skipIf(!url)('CN-10 kho PostgreSQL', () => {
  let store: PgStore
  let db: pg.Pool

  beforeAll(async () => {
    store = new PgStore(url!)
    db = new pg.Pool({ connectionString: url })
    await store.ensureSchema()
  })

  afterAll(async () => {
    await db.query(`delete from commands where game_id like $1`, [`${run}%`])
    await db.query(`delete from games where id like $1`, [`${run}%`])
    await db.end()
    await store.close()
  })

  it('CN-10/AC-02: lưu c1 ở 12 rồi c2 ở 13: một dòng games state_version 13, hai dòng commands', async () => {
    const g1 = `${run}-a`
    await store.saveCommand(g1, 'c1', 12, { commandId: 'c1', ok: true }, saveOf(g1, 12, 'playing', 1))
    await store.saveCommand(g1, 'c2', 13, { commandId: 'c2', ok: true }, saveOf(g1, 13, 'playing', 2))

    const games = await db.query('select state_version, data from games where id = $1', [g1])
    expect(games.rowCount).toBe(1)
    expect(games.rows[0].state_version).toBe(13)
    expect(games.rows[0].data.state.stateVersion).toBe(13)
    expect(games.rows[0].data.state.lastFee.fee).toBe(2)
    // CN-11/AC-22: mã đã có ván thì không cấp cho phòng mới.
    expect(await store.hasGame(g1)).toBe(true)
    expect(await store.hasGame(`${run}-chua-co`)).toBe(false)
    const commands = await db.query('select command_id from commands where game_id = $1 order by command_id', [g1])
    expect(commands.rows.map((r) => r.command_id)).toEqual(['c1', 'c2'])
  })

  it('CN-10/AC-03: lưu lại (g1, c1) trả kết quả cũ, không ghi đè, state_version vẫn 12', async () => {
    const g1 = `${run}-b`
    const first = await store.saveCommand(g1, 'c1', 12, { commandId: 'c1', ok: true }, saveOf(g1, 12))
    expect(first).toEqual({ saved: true })

    const again = await store.saveCommand(g1, 'c1', 14, { commandId: 'c1', ok: false, reason: 'x' }, saveOf(g1, 14))
    expect(again).toEqual({ saved: false, result: { commandId: 'c1', ok: true } })
    const games = await db.query('select state_version from games where id = $1', [g1])
    expect(games.rows[0].state_version).toBe(12)
  })

  it('CN-10/AC-04: loadUnfinished chỉ trả ván đang chơi, bỏ ván ended và bản lưu cũ', async () => {
    const g1 = `${run}-c1`
    const g2 = `${run}-c2`
    const g3 = `${run}-c3`
    await store.saveCommand(g1, 'c1', 5, { commandId: 'c1', ok: true }, saveOf(g1, 5, 'playing'))
    await store.saveCommand(g2, 'c1', 9, { commandId: 'c1', ok: true }, saveOf(g2, 9, 'ended'))
    await db.query(
      `insert into games (id, save_version, state_version, phase, data) values ($1, 0, 3, 'playing', $2)`,
      [g3, { ...saveOf(g3, 3), saveVersion: 0 }],
    )

    const ids = (await store.loadUnfinished()).map((s) => s.gameId).filter((id) => id.startsWith(run))
    expect(ids).toContain(g1)
    expect(ids).not.toContain(g2)
    expect(ids).not.toContain(g3)
  })
})
