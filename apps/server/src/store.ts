import { readFileSync } from 'node:fs'
import pg from 'pg'
import type { CommandResult } from '@benden/protocol'
import { SAVE_VERSION, readableSave, type SaveData } from './save'

export type SaveOutcome = { saved: true } | { saved: false; result: CommandResult }

/** Nơi lưu ván (CN-10). Ghi ảnh chụp ván và kết quả lệnh trong một giao dịch (BR-CN10-01). */
export interface GameStore {
  ensureSchema(): Promise<void>
  /** Lưu trùng `(gameId, commandId)` thì không ghi gì, trả kết quả cũ (BR-CN10-02). */
  saveCommand(gameId: string, commandId: string, stateVersion: number, result: CommandResult, save: SaveData): Promise<SaveOutcome>
  /** Ván chưa kết thúc, bản lưu còn đọc được (`readableSave`). */
  loadUnfinished(): Promise<SaveData[]>
  /** Mã này đã có ván dùng chưa, kể cả ván đã kết thúc: dùng lại thì ghi đè lên ván cũ (BR-CN11-07). */
  hasGame(gameId: string): Promise<boolean>
  /** Kết quả các lệnh gần nhất của một ván, cũ trước mới sau. */
  loadRecentCommands(gameId: string, limit: number): Promise<CommandResult[]>
  close(): Promise<void>
}

/** Không có PostgreSQL: chạy như trước CN-10, không lưu gì (AC-15). */
export class MemoryStore implements GameStore {
  async ensureSchema() {}
  async saveCommand(): Promise<SaveOutcome> {
    return { saved: true }
  }
  async loadUnfinished() {
    return []
  }
  async hasGame(_gameId: string) {
    return false
  }
  async loadRecentCommands() {
    return []
  }
  async close() {}
}

export class PgStore implements GameStore {
  private pool: pg.Pool

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString, max: 4 })
    // Kết nối rảnh bị PostgreSQL cắt (tắt, khởi động lại): chỉ ghi log, không để máy chủ sập.
    // Lần ghi sau mở kết nối mới; ghi lỗi thì phòng trả `save-failed` (BR-CN10-03).
    this.pool.on('error', (err) => console.error('PostgreSQL ngắt kết nối:', err.message))
  }

  async ensureSchema() {
    await this.pool.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  }

  async saveCommand(gameId: string, commandId: string, stateVersion: number, result: CommandResult, save: SaveData): Promise<SaveOutcome> {
    const client = await this.pool.connect()
    try {
      await client.query('begin')
      // Lần đầu của ván: tạo dòng để khoá ngoại của `commands` có chỗ trỏ tới.
      await client.query(
        `insert into games (id, save_version, state_version, phase, data) values ($1, $2, $3, $4, $5)
         on conflict (id) do nothing`,
        [gameId, save.saveVersion, stateVersion, save.state.phase, save],
      )
      const inserted = await client.query(
        `insert into commands (game_id, command_id, state_version, result) values ($1, $2, $3, $4)
         on conflict do nothing returning command_id`,
        [gameId, commandId, stateVersion, result],
      )
      if (inserted.rowCount === 0) {
        const old = await client.query<{ result: CommandResult }>(
          'select result from commands where game_id = $1 and command_id = $2',
          [gameId, commandId],
        )
        await client.query('rollback')
        return { saved: false, result: old.rows[0]!.result }
      }
      await client.query(
        `update games set save_version = $2, state_version = $3, phase = $4, data = $5, updated_at = now() where id = $1`,
        [gameId, save.saveVersion, stateVersion, save.state.phase, save],
      )
      await client.query('commit')
      return { saved: true }
    } catch (err) {
      await client.query('rollback').catch(() => {})
      throw err
    } finally {
      client.release()
    }
  }

  async loadUnfinished(): Promise<SaveData[]> {
    const rows = await this.pool.query<{ id: string; save_version: number; data: SaveData }>(
      `select id, save_version, data from games where phase <> 'ended' order by updated_at`,
    )
    const out: SaveData[] = []
    for (const row of rows.rows) {
      if (!readableSave(row.save_version)) {
        console.warn(`Bỏ qua ván ${row.id}: bản lưu ${row.save_version}, cần ${SAVE_VERSION}`)
        continue
      }
      out.push(row.data)
    }
    return out
  }

  async hasGame(gameId: string): Promise<boolean> {
    return (await this.pool.query('select 1 from games where id = $1', [gameId])).rowCount! > 0
  }

  async loadRecentCommands(gameId: string, limit: number): Promise<CommandResult[]> {
    const rows = await this.pool.query<{ result: CommandResult }>(
      `select result from (
         select result, created_at, state_version from commands where game_id = $1
         order by created_at desc, state_version desc limit $2
       ) recent order by created_at, state_version`,
      [gameId, limit],
    )
    return rows.rows.map((r) => r.result)
  }

  async close() {
    await this.pool.end()
  }
}

/** Có `DATABASE_URL` thì lưu vào PostgreSQL, không thì chạy không lưu. */
export function createStore(env: NodeJS.ProcessEnv = process.env): GameStore {
  const url = env.DATABASE_URL
  if (!url) {
    console.warn('Không lưu ván: thiếu DATABASE_URL')
    return new MemoryStore()
  }
  return new PgStore(url)
}
