import { expect, test } from '@playwright/test'
import { chooseOrder, clickIfEnabled, openTwoPlayers } from './helpers'

test('CN-15/AC-05: bấm một ô trên bàn thì thấy chủ, giá và số dư nếu mua', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['O1', 'O2'])
  const { mover } = await chooseOrder(a, b)
  const label = a.locator('.tile-label', { hasText: 'Phòng Thư' })
  await expect(label).toBeVisible()
  const box = (await label.boundingBox())!
  await a.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  const info = a.getByTestId('tile-info')
  await expect(info).toContainText('Phòng Thư')
  await expect(info).toContainText('Chưa có chủ')
  await expect(info).toContainText('120 CR')
  // Người đi sau có 1.560 CR đầu ván (CN-02, BR-CN02-04).
  await expect(info).toContainText(`Mua xong còn ${mover === a ? 1380 : 1440} CR`)
})

test('CN-15/AC-06: mua lô thì cả hai trang có cùng một dòng nhật ký', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['N1', 'N2'])
  await chooseOrder(a, b)
  const bought = a.getByTestId('log-row').filter({ hasText: ' mua ' })
  await expect
    .poll(
      async () => {
        for (const p of [a, b]) for (const id of ['roll', 'buy', 'end-turn']) await clickIfEnabled(p.getByTestId(id))
        return bought.count()
      },
      { timeout: 40_000, intervals: [200] },
    )
    .toBeGreaterThan(0)
  const line = (await bought.last().textContent())!
  expect(line).toMatch(/^N[12] mua .+−\d+ CR$/)
  await expect(b.getByTestId('log-row').filter({ hasText: line })).toHaveCount(1)
})

test('CN-15/AC-07: điện thoại dọc thấy đủ bàn, nút tung ở đáy dù đang ở thẻ nào', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['D1', 'D2'])
  await chooseOrder(a, b)
  await a.setViewportSize({ width: 390, height: 844 })
  const roll = a.getByTestId('roll')
  const inThumbZone = async () => {
    const box = (await roll.boundingBox())!
    return box.y >= 844 * 0.75 && box.y + box.height <= 844
  }
  await expect.poll(inThumbZone).toBe(true)
  expect(await a.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

  const canvas = (await a.locator('canvas').boundingBox())!
  await expect
    .poll(async () => {
      const boxes = await a.locator('.tile-label').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
      return boxes.filter((r) => r.left >= canvas.x && r.right <= canvas.x + canvas.width && r.top >= canvas.y && r.bottom <= canvas.y + canvas.height).length
    })
    .toBe(24)

  await expect(a.getByTestId('log')).toBeHidden()
  await a.getByTestId('tab-log').click()
  await expect(a.locator('.log')).toBeVisible()
  await expect(a.getByTestId('players')).toBeHidden()
  expect(await inThumbZone()).toBe(true)
})
