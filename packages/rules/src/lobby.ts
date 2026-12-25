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

/** Nhân vật được gán sẵn lúc vào phòng thì còn nhường được; tự chọn hay đã sẵn sàng thì giữ chắc (BR-CN20-M3). */
export const holdsFirmly = (seat: { picked: boolean; ready: boolean }) => seat.picked || seat.ready

/** Chọn nhân vật ở phòng chờ (BR-CN20-02). `taken` là nhân vật các ghế khác đang giữ chắc. */
export function checkPick(input: { character: string; taken: Iterable<string>; ready: boolean }): PickResult {
  if (!CHARACTERS.some((c) => c.id === input.character)) return { ok: false, reason: 'bad-character' }
  if (input.ready) return { ok: false, reason: 'already-ready' }
  if (new Set(input.taken).has(input.character)) return { ok: false, reason: 'character-taken' }
  return { ok: true }
}

/** Chủ phòng: ghế vào sớm nhất còn lại; `ids` theo thứ tự vào phòng (BR-CN20-M1). */
export function hostOf(ids: Iterable<string>): string {
  for (const id of ids) return id
  return ''
}

/** Đủ người, mọi ghế đang kết nối, mọi ghế trừ chủ phòng (ghế đầu) sẵn sàng thì chủ phòng vào game được (BR-CN20-M2). */
export function canStart(seats: readonly { ready: boolean; connected: boolean }[]): boolean {
  return seats.length >= MIN_PLAYERS && seats.every((s, i) => s.connected && (i === 0 || s.ready))
}
