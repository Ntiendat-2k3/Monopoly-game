import { expect } from '@playwright/test'
import { chooseOrder, openGame, openTwoPlayers, test } from './helpers'

test('CN-15/AC-05: bấm một ô trên bàn thì thấy tên, chủ, giá và câu đùa', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['O1', 'O2'])
  await chooseOrder(a, b)
  const label = a.locator('.tile-label', { hasText: 'Quán Bún Quát' })
  await expect(label).toBeVisible()
  const box = (await label.boundingBox())!
  await a.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  const info = a.getByTestId('tile-info')
  await expect(info).toContainText('Quán Bún Quát')
  await expect(info).toContainText('Chưa ai mua')
  await expect(info).toContainText('120 CR')
  await expect(info).toContainText('Ngon, nhưng đừng hỏi thêm rau')
})

test('CN-15/AC-06: mua lô thì cả hai trang có cùng một dòng nhật ký', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'buy', players: { Kinh: { position: 16 } } })
  await a.getByTestId('choice-1').click()
  await a.getByTestId('buy').click()
  await expect(a.getByTestId('end-turn')).toBeEnabled()
  for (const p of [a, b]) await p.getByTestId('tab-log').click()
  // Mua kèm xây là một dòng; dấu theo người xem.
  await expect(a.getByTestId('log-row')).toHaveText([/^Bạn mua Hồ Sống Ảo, xây 1 nhà−280\sCR$/])
  await expect(b.getByTestId('log-row')).toHaveText([/^Kinh mua Hồ Sống Ảo, xây 1 nhà280\sCR$/])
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
      return boxes.map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })).filter((p) => p.x > canvas.x && p.x < canvas.x + canvas.width && p.y > canvas.y && p.y < canvas.y + canvas.height).length
    })
    .toBe(40)

  await expect(a.getByTestId('log')).toBeHidden()
  await a.getByTestId('tab-log').click()
  await expect(a.locator('.log')).toBeVisible()
  expect(await inThumbZone()).toBe(true)
})
