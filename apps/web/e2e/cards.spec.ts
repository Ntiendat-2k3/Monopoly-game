import { expect } from '@playwright/test'
import { openGame, test } from './helpers'

test('CN-07/AC-27: bốn lá úp, chọn một thì lật ra, hai trang cùng thấy lá đó', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'card', players: { Kinh: { position: 2 } } })
  const table = a.getByTestId('pick-card')
  await expect(table).toContainText('Hên Xui')
  await expect(table.getByRole('button')).toHaveCount(4)
  await expect(b.getByText('Kinh đang tính chọn lá Hên Xui nào')).toBeVisible()
  await expect(b.getByTestId('pick-card')).toHaveCount(0)

  await a.getByTestId('card-2').click()
  await expect(table.getByRole('button')).toHaveCount(0)
  const name = (await a.getByTestId('card-taken').locator('strong').textContent())!
  expect(await table.locator('li').nth(2).textContent()).toContain(name)
  const words = await table.locator('li strong').allTextContents()
  expect(new Set(words).size).toBe(4)
  await expect(table).toHaveCount(0)
  for (const p of [a, b]) await expect(p.getByTestId('last-card')).toContainText(`Kinh rút ${name}: `)
})
