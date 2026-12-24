import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect } from '@playwright/test'
import type { GameSnapshot, LogReason, PlayerSnapshot } from '@benden/protocol'
import { CHARACTERS } from '@benden/rules'
import { OWNER_BADGE_RADIUS, tilePlacement, tokenPlacement } from '../src/board/layout'
import { compare } from '../src/board/motion'
import { ownerMarks } from '../src/board/placement'
import { MOODS, reactions, restingMood } from '../src/moods'
import { openTwoPlayers, test } from './helpers'

const PLAYER = { position: 0, doubles: 0, signalLost: false, signalTries: 0, orderRoll: 7, mustReroll: false, bankrupt: false } as PlayerSnapshot
type Change = Partial<Omit<GameSnapshot, 'players' | 'debt'>> & { a?: Partial<PlayerSnapshot>; debtor?: string }

/** Trạng thái gọn: chỉ các trường mà phần nét mặt đọc. */
function state({ a, debtor = '', ...rest }: Change = {}): GameSnapshot {
  return { stateVersion: 1, phase: 'playing', turn: 'b', winner: '', lastRoll: [1, 2], log: [], debt: { debtor }, players: { a: { ...PLAYER, ...a }, b: PLAYER }, ...rest } as GameSnapshot
}
const line = (reason: LogReason, from = 'a', to = '') => [{ seq: 4, from, to, amount: 10, reason, tile: 3 }]

test('CN-14/AC-01: bốn chân dung khác nhau, chọn Sóng thì hai trang cùng thấy', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  const drawings = await Promise.all(CHARACTERS.map((c) => b.getByTestId(`pick-${c.id}`).locator('img').first().getAttribute('src')))
  expect(new Set(drawings).size).toBe(4)
  await b.getByTestId('pick-song').click()
  for (const p of [a, b]) {
    await expect(p.getByTestId('player').filter({ hasText: 'Muc' }).getByTestId('portrait')).toHaveAttribute('data-character', 'song')
  }
})

test('CN-14/AC-02: nét thường theo tình huống, bảy nét khác nhau', () => {
  expect(restingMood(state({ turn: 'a' }), 'a')).toBe('turn')
  expect(restingMood(state({ turn: 'a', debtor: 'a' }), 'a')).toBe('trouble')
  expect(restingMood(state({ a: { signalLost: true } }), 'a')).toBe('trouble')
  expect(restingMood(state({ a: { bankrupt: true } }), 'a')).toBe('trouble')
  expect(restingMood(state({ phase: 'ended', winner: 'a' }), 'a')).toBe('win')
  expect(restingMood(state(), 'a')).toBe('idle')
  for (const { id } of CHARACTERS) {
    const drawing = (mood: string) => readFileSync(fileURLToPath(new URL(`../src/assets/nhan-vat/mat/${id}-${mood}.webp`, import.meta.url)))
    expect(new Set(MOODS.map((m) => createHash('sha1').update(drawing(m)).digest('hex'))).size, id).toBe(7)
  }
})

test('CN-14/AC-03: trả tiền thuê thì người trả nhăn, người nhận cười, tiền bay khi quân tới nơi', () => {
  const prev = state()
  const next = state({ stateVersion: 2, a: { position: 3 }, log: line('rent', 'a', 'b') })
  const change = compare(prev, next)
  if (typeof change === 'string') throw new Error('phải nhận ra lần tung')
  expect(reactions(prev, next, change.roll, false)).toEqual({
    at: 4380,
    moods: { a: 'pay', b: 'collect' },
    transfers: [{ from: 'a', to: 'b', amount: 10 }],
    lead: 'b',
  })
})

test('CN-14/AC-04: mua thì vui, trả phí thì nhăn, việc khác giữ nét thường', () => {
  const after = (reason: LogReason, from?: string, to?: string) => reactions(state(), state({ stateVersion: 2, log: line(reason, from, to) }), null, false)
  for (const reason of ['buy', 'auction'] as const) expect(after(reason)).toEqual({ at: 0, moods: { a: 'buy' }, transfers: [], lead: 'a' })
  expect(after('fee')).toEqual({ at: 0, moods: { a: 'pay' }, transfers: [], lead: 'a' })
  expect(after('build')).toBeNull()
  expect(after('salary', '', 'a')).toBeNull()
  // Dòng cũ không gây phản ứng lần nữa; vào lại hay lỡ lệnh thì không tới bước tính phản ứng.
  expect(reactions(state({ log: line('buy') }), state({ stateVersion: 2, log: line('buy') }), null, false)).toBeNull()
  expect(compare(null, state({ log: line('buy') }))).toBe('missed')
  expect(compare(state(), state({ stateVersion: 5, log: line('buy') }))).toBe('missed')
})

test('CN-14/AC-05: huy hiệu đúng mặt, màu của chủ, nằm trong ô, không chạm dải nhà và quân', () => {
  const players = Object.fromEntries(CHARACTERS.map((c) => [c.id, { character: c.id }]))
  const marks = ownerMarks({ 1: 'kinh', 7: 'song', 13: 'muc', 19: 'lua' }, players)
  expect(marks.map((m) => [m.tile, m.character, m.color])).toEqual([
    [1, 'kinh', '#10D5E8'],
    [7, 'song', '#FFC02E'],
    [13, 'muc', '#FF3D8E'],
    [19, 'lua', '#C9C2FF'],
  ])
  for (const { tile, ...badge } of marks) {
    const p = tilePlacement(tile)
    const reach = Math.max(Math.abs(badge.x - p.x), Math.abs(badge.z - p.z)) + OWNER_BADGE_RADIUS
    expect(reach).toBeLessThanOrEqual(0.5)
    // Dải màu bắt đầu cách giữa ô 0,14 về phía trong.
    const inward = (badge.x - p.x) * p.inX + (badge.z - p.z) * p.inZ
    expect(inward + OWNER_BADGE_RADIUS).toBeLessThan(0.14)
    // Đế quân bán kính 0,12.
    for (const seat of [0, 1, 2, 3]) {
      const t = tokenPlacement(tile, seat)
      expect(Math.hypot(t.x - badge.x, t.z - badge.z), `ô ${tile} ghế ${seat}`).toBeGreaterThanOrEqual(0.12 + OWNER_BADGE_RADIUS)
    }
  }
})
