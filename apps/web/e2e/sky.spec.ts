import { expect } from '@playwright/test'
import { openGame, stage, test } from './helpers'

const RICH = { players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } } }

test('CN-41/AC-19: sang vòng 21 chủ phòng chọn cho đảo bay, người kia chờ; cả hai thấy đảo bay lên', async ({ browser }) => {
  const { a, b } = await openGame(browser, { ...RICH, turn: 'Muc', turnStep: 'end', round: 20, owners: { 1: 'Kinh', 6: 'Muc' }, levels: { 1: 2 } })
  await expect(a.getByTestId('round')).toContainText('còn 1 vòng nữa đảo đổi hình')
  await b.getByTestId('end-turn').click()
  await expect(a.getByTestId('isle-panel')).toBeVisible({ timeout: 20_000 })
  await expect(b.getByTestId('isle-wait')).toContainText('Kinh đang chọn')
  await expect(b.getByTestId('isle-panel')).toHaveCount(0)

  await a.getByTestId('isle-broken').click()
  await expect(a.getByTestId('pick-isle')).toHaveText('Cho đảo chìm xuống')
  await a.getByTestId('isle-tet').click()
  await expect(a.getByTestId('pick-isle')).toHaveText('Cho cả làng ăn Tết')
  await a.getByTestId('isle-sky').click()
  await a.getByTestId('pick-isle').click()
  for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText('Cả đảo bay lên trời!', { timeout: 40_000 })
  await expect(a.getByTestId('roll')).toBeEnabled({ timeout: 40_000 })
  for (const p of [a, b]) await expect(p.locator('.tile-label', { hasText: 'Đào Tiên' })).toHaveCount(1)
})

test('CN-41/AC-20: tới bến thì được hỏi lên vòng sen; vào Sao Vàng thì balo có thẻ Nửa Thuê; Cầu Vồng tự chọn số ô', async ({ browser }) => {
  const { a, b } = await openGame(browser, { ...RICH, isle: 'sky', round: 22, turnStep: 'climb', players: { Kinh: { credits: 1000, position: 5 }, Muc: { credits: 1000, position: 12 } } })
  await expect(a.getByTestId('climb-panel')).toBeVisible()
  await expect(a.getByTestId('climb-stay')).toBeVisible()
  await a.getByTestId('climb-up').click()
  await expect(a.getByTestId('told')).toContainText('Bạn lên vòng sen')
  await expect(b.getByTestId('told')).toContainText('Kinh lên vòng sen')

  // Đang ở ô sen 59, đi 5 ô thì tới Sao Vàng 64, vẫn còn ở vòng sen.
  await stage(a, { turnStep: 'steer', players: { Kinh: { rainbow: true } } })
  await expect(a.getByTestId('steer-panel')).toBeVisible({ timeout: 15_000 })
  await expect(a.getByTestId('steer-5')).toContainText('5 ô, tới Sao Vàng')
  await a.getByTestId('steer-5').click()
  await a.getByTestId('steer').click()
  await expect(a.getByTestId('told')).toContainText('Bạn được thẻ Nửa Thuê', { timeout: 15_000 })
  await a.getByTestId('tab-bag').click()
  await expect(a.getByTestId('bag-half')).toContainText('còn một nửa')
})

test('CN-41/AC-20: Khóa Xích khóa ô của người khác, xem ô đó thấy đang khóa', async ({ browser }) => {
  const { a, b } = await openGame(browser, { isle: 'sky', round: 22, turnStep: 'lock', owners: { 6: 'Muc', 39: 'Muc', 1: 'Kinh' }, players: { Kinh: { credits: 1000, position: 49 }, Muc: { credits: 1000 } } })
  await expect(a.getByTestId('tile-pick')).toBeVisible()
  await expect(a.getByTestId('tile-option-1')).toHaveCount(0)
  await expect(a.getByTestId('tile-option-39')).toHaveAttribute('aria-checked', 'true')
  await a.getByTestId('tile-option-6').click()
  await a.getByTestId('pick-tile').click()
  await expect(b.getByTestId('told')).toContainText('Kinh khóa')
  await b.getByTestId('tab-menu').click()
  await b.getByTestId('tile-select').selectOption('6')
  await expect(b.getByTestId('tile-sky')).toContainText('tới hết vòng 24')
})
