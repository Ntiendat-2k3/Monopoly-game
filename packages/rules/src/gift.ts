/** Mức lì xì (BR-CN36-01). */
export const GIFT_AMOUNTS = [20, 50, 100, 200] as const
/** Số câu gửi kèm; chữ ở `apps/web/src/says.ts`. */
export const GIFT_LINES = 4

/** `active`: những người còn trong ván; `debtor`: người đang thiếu tiền, rỗng là không ai. */
export function checkGift(
  gift: { from: string; to: string; amount: number; line: number },
  table: { active: readonly string[]; credits: number; debtor: string },
): { ok: true } | { ok: false; reason: 'bad-gift' | 'in-debt' | 'not-enough-credits' } {
  const { from, to, amount, line } = gift
  const known = (GIFT_AMOUNTS as readonly number[]).includes(amount) && Number.isInteger(line) && line >= 0 && line < GIFT_LINES
  if (!known || from === to || !table.active.includes(from) || !table.active.includes(to)) return { ok: false, reason: 'bad-gift' }
  // Đang thiếu tiền mà còn cho đi là né chủ nợ.
  if (table.debtor === from) return { ok: false, reason: 'in-debt' }
  if (table.credits < amount) return { ok: false, reason: 'not-enough-credits' }
  return { ok: true }
}
