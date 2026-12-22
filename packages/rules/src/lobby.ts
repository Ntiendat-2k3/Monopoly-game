/** Bốn nhân vật, theo thứ tự gán khi vào phòng (BR-CN20-02). Không có chỉ số nào ảnh hưởng luật (BR-11). */
export type CharacterId = 'kinh' | 'muc' | 'song' | 'lua'
export const CHARACTERS: readonly { id: CharacterId; name: string }[] = [
  { id: 'kinh', name: 'Kính' },
  { id: 'muc', name: 'Mực' },
  { id: 'song', name: 'Sóng' },
  { id: 'lua', name: 'Lụa' },
]

/** Số người tối thiểu để bắt đầu ván (YC-02). */
export const MIN_PLAYERS = 2

/** Nhân vật trống đầu tiên; null là hết. */
export function firstFree(taken: Iterable<string>): CharacterId | null {
  const used = new Set(taken)
  return CHARACTERS.find((c) => !used.has(c.id))?.id ?? null
}

export type PickReason = 'bad-character' | 'already-ready' | 'character-taken'
export type PickResult = { ok: true } | { ok: false; reason: PickReason }

/** Chọn nhân vật ở phòng chờ (BR-CN20-02). `taken` là nhân vật của các ghế khác. */
export function checkPick(input: { character: string; taken: Iterable<string>; ready: boolean }): PickResult {
  if (!CHARACTERS.some((c) => c.id === input.character)) return { ok: false, reason: 'bad-character' }
  if (input.ready) return { ok: false, reason: 'already-ready' }
  if (new Set(input.taken).has(input.character)) return { ok: false, reason: 'character-taken' }
  return { ok: true }
}

/** Đủ người, mọi ghế sẵn sàng và đang kết nối thì ván bắt đầu (BR-CN20-01). */
export function canStart(seats: readonly { ready: boolean; connected: boolean }[]): boolean {
  return seats.length >= MIN_PLAYERS && seats.every((s) => s.ready && s.connected)
}
