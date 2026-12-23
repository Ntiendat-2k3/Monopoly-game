import { afterEach, describe, expect, it } from 'vitest'
import { GameRoom } from './GameRoom'
import { newRoomCode } from './roomCode'
import { MemoryStore } from './store'

describe('mã phòng', () => {
  afterEach(() => {
    GameRoom.store = new MemoryStore()
  })

  it('CN-11/AC-22: mã có đúng 5 chữ số, gặp mã đã dùng thì lấy mã khác', async () => {
    for (let i = 0; i < 200; i++) expect(await newRoomCode(() => false)).toMatch(/^[1-9]\d{4}$/)
    const picks = [48213, 48213, 70551]
    expect(await newRoomCode((code) => code === '48213', () => picks.shift()!)).toBe('70551')
    await expect(newRoomCode(() => true)).rejects.toThrow('Không còn mã phòng trống')
  })

  it('CN-11/AC-22: phòng mới nhận mã 5 số, không trùng ván đã lưu', async () => {
    const asked: string[] = []
    const store = new MemoryStore()
    store.hasGame = async (id: string) => asked.push(id) === 1
    GameRoom.store = store
    const room = new GameRoom()
    await room.onCreate()
    expect(asked).toHaveLength(2)
    expect(room.roomId).toBe(asked[1])
    expect(room.roomId).toMatch(/^[1-9]\d{4}$/)
  })
})
