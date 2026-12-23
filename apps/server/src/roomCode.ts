import { randomInt } from 'node:crypto'

const TRIES = 50

/** Mã phòng 5 chữ số để đọc miệng hay nhắn cho bạn (BR-CN11-07); số đầu khác 0. `taken` cho biết mã đã có phòng hay ván dùng. */
export async function newRoomCode(taken: (code: string) => boolean | Promise<boolean>, pick: () => number = () => randomInt(10_000, 100_000)): Promise<string> {
  for (let i = 0; i < TRIES; i++) {
    const code = String(pick())
    if (!(await taken(code))) return code
  }
  throw new Error('Không còn mã phòng trống')
}
