import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect } from '@playwright/test'
import type { GameSnapshot, LogReason, PlayerSnapshot } from '@benden/protocol'
import { CHARACTERS } from '@benden/rules'
import { OWNER_BADGE_RADIUS, STRIP_DEPTH, TILE_DEPTH, onTile, tilePlacement, tokenPlacement } from '../src/board/layout'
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
  const prev = state({ turn: 'a' })
  const next = state({ stateVersion: 2, turn: 'a', a: { position: 3 }, log: line('rent', 'a', 'b') })
  const change = compare(prev, next)
  if (typeof change === 'string') throw new Error('phải nhận ra lần tung')
  expect(reactions(prev, next, change.roll, false)).toEqual({
    at: 4380,
    moods: { a: 'pay', b: 'collect' },
    transfers: [{ from: 'a', to: 'b', amount: 10 }],
    lead: 'b',
  })
})

test('CN-14/AC-04: mua, mua lại thì vui, bị mua lại thì buồn, trả phí thì nhăn, việc khác giữ nét thường', () => {
  const after = (reason: LogReason, from?: string, to?: string) => reactions(state(), state({ stateVersion: 2, log: line(reason, from, to) }), null, false)
  expect(after('takeover', 'a', 'b')?.moods).toEqual({ a: 'buy', b: 'trouble' })
  expect(after('buy')).toEqual({ at: 0, moods: { a: 'buy' }, transfers: [], lead: 'a' })
  expect(after('fee')).toEqual({ at: 0, moods: { a: 'pay' }, transfers: [], lead: 'a' })
  expect(after('build')).toBeNull()
  expect(after('salary', '', 'a')).toBeNull()
  // Dòng cũ không gây phản ứng lần nữa; vào lại hay lỡ lệnh thì không tới bước tính phản ứng.
  expect(reactions(state({ log: line('buy') }), state({ stateVersion: 2, log: line('buy') }), null, false)).toBeNull()
  expect(compare(null, state({ log: line('buy') }))).toBe('missed')
  expect(compare(state(), state({ stateVersion: 5, log: line('buy') }))).toBe('missed')
})

test('CN-14/AC-05: huy hiệu đúng mặt của chủ, nằm trong ô, không chạm dải nhà và quân', () => {
  const players = Object.fromEntries(CHARACTERS.map((c) => [c.id, { character: c.id }]))
  const marks = ownerMarks({ 1: 'kinh', 13: 'song', 21: 'muc', 34: 'lua' }, players)
  expect(marks.map((m) => [m.tile, m.character])).toEqual([
    [1, 'kinh'],
    [13, 'song'],
    [21, 'muc'],
    [34, 'lua'],
  ])
  for (const { tile, ...badge } of marks) {
    const p = tilePlacement(tile)
    const unit = onTile(tile, 1, 0)
    const [cos, sin] = [unit.x - p.x, unit.z - p.z]
    const along = (badge.x - p.x) * cos + (badge.z - p.z) * sin
    const out = -(badge.x - p.x) * sin + (badge.z - p.z) * cos
    expect(Math.abs(along) + OWNER_BADGE_RADIUS).toBeLessThanOrEqual(p.width / 2)
    expect(out + OWNER_BADGE_RADIUS).toBeLessThanOrEqual(p.depth / 2)
    // Dải nhà nằm ở mép trong.
    expect(out - OWNER_BADGE_RADIUS).toBeGreaterThan(STRIP_DEPTH - TILE_DEPTH / 2)
    // Chỗ chân quân, bán kính 0,12; đứng một mình hay chung ô.
    const spots = [tokenPlacement(tile), ...[0, 1, 2, 3].map((slot) => tokenPlacement(tile, slot, 4))]
    for (const [i, t] of spots.entries()) expect(Math.hypot(t.x - badge.x, t.z - badge.z), `ô ${tile} chỗ ${i}`).toBeGreaterThanOrEqual(0.12 + OWNER_BADGE_RADIUS)
  }
})
