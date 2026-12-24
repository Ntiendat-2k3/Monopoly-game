import { expect } from '@playwright/test'
import { openGame, test } from './helpers'

test('CN-06/AC-22: cai ngục tới bắt, không đi thì mất 50 và bị nhân vật than, đi thì xong', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'arrest', arrest: 'transfer', players: { Kinh: { position: 30, credits: 2000 } } })
  const cop = a.getByTestId('arrest')
  await expect(cop).toContainText('Mày đi theo tao vào tù, nhanh!')
  await expect(cop.getByRole('button')).toHaveText(['Không đi', 'Đi'])
  // Không báo trước chuyện mất tiền (BR-CN06-M3).
  await expect(cop).not.toContainText(/50|CR|tiền/)
  await expect(b.getByText('Kinh đang tính cách cãi cai ngục')).toBeVisible()
  await expect(b.getByTestId('arrest')).toHaveCount(0)

  for (const left of ['1.950', '1.900']) {
    await a.getByTestId('refuse-jail').click()
    for (const p of [a, b]) await expect(p.getByTestId('position').filter({ hasText: `ô 30 · ${left} CR` })).toHaveCount(1)
    await expect(a.getByTestId('arrest-speech')).toContainText('50 CR')
    await expect(cop).toBeVisible()
  }
  await a.getByTestId('go-jail').click()
  await expect(cop).toHaveCount(0)
  for (const p of [a, b]) {
    await expect(p.getByTestId('position').filter({ hasText: 'ô 10 · 1.900 CR' })).toHaveCount(1)
    await expect(p.getByText('mất sóng', { exact: true })).toBeVisible()
  }
  await expect(a.getByTestId('end-turn')).toBeEnabled()
})
