import { expect } from '@playwright/test'
import { openGame, test } from './helpers'

test('CN-05/AC-17: Đất của tôi ghi từng khu, tiền khách trả, mở ra có sáu mức thuê và giá mua lại', async ({ browser }) => {
  const { a } = await openGame(browser, { owners: { 6: 'Kinh', 8: 'Kinh', 14: 'Kinh' }, levels: { 6: 2, 14: 1 } })
  await a.getByTestId('tab-land').click()
  const panel = a.getByTestId('land-panel')
  await expect(panel).toContainText('Muốn xây, bạn phải đi trúng ô của mình. Mỗi lần xây thêm tối đa 2 cấp.')
  const food = panel.locator('section', { hasText: 'Phố Ăn Vặt' })
  await expect(food).toContainText('2/3 ô')
  await expect(food.locator('li', { hasText: 'Quán Bún Quát' })).toContainText('Chưa ai mua, giá 120')
  const row = panel.getByTestId('land-row').filter({ hasText: 'Ngõ Trà Đá' })
  await expect(row).toContainText('2 nhà')
  await expect(row).toContainText(/90\sCR/)
  await row.click()
  await expect(food.locator('.steps > div')).toHaveCount(6)
  await expect(food.locator('.steps .on')).toHaveText('2 nhà90')
  await expect(food).toContainText(/Ai muốn mua lại ô này phải trả bạn 400\sCR/)
})

test('CN-08/AC-30: chọn bán cho đủ rồi mới trả, làm lại được, chưa trả thì trang kia không đổi', async ({ browser }) => {
  const { a, b } = await openGame(browser, {
    turnStep: 'debt', owners: { 6: 'Kinh', 8: 'Kinh', 14: 'Kinh', 39: 'Kinh', 12: 'Kinh', 34: 'Muc' }, levels: { 6: 2, 14: 1, 34: 2 },
    players: { Kinh: { position: 34, credits: 180 } }, debt: { debtor: 'Kinh', creditor: 'Muc', amount: 450, reason: 'rent' },
  })
  const lack = a.getByTestId('debt-lack')
  const pay = a.getByTestId('pay-debt')
  const others = async () => [await b.getByTestId('position').allTextContents(), await b.getByTestId('owned').allTextContents()]
  await expect(lack).toHaveText('Bạn còn thiếu 270 CR')
  await expect(pay).toHaveText('Thiếu 270 CR')
  await expect(pay).toBeDisabled()
  const before = await others()
  await a.getByTestId('sell-6').click()
  await expect(lack).toHaveText('Bạn còn thiếu 245 CR')
  await a.getByTestId('sell-39').click()
  await expect(lack).toHaveText('Bạn còn thiếu 45 CR')
  await a.getByTestId('reset-debt').click()
  await expect(lack).toHaveText('Bạn còn thiếu 270 CR')
  await a.getByTestId('sell-39').click()
  await a.getByTestId('sell-12').click()
  await expect(pay).toHaveText('Trả Muc 450 CR')
  expect(await others()).toEqual(before)
  await pay.click()
  await expect(a.getByTestId('debt-panel')).toHaveCount(0)
  await expect.poll(async () => (await others())[0]!.join()).toContain('ô 34 · 5 CR')
})

test('CN-09/AC-19: màn Giao dịch ghi số nhà và tiền đã bỏ ra, nhà đi theo đất', async ({ browser }) => {
  const { a } = await openGame(browser, { owners: { 14: 'Kinh', 26: 'Muc', 27: 'Muc' }, levels: { 14: 1, 27: 2 } })
  await a.getByTestId('tab-trade').click()
  const trade = a.getByTestId('trade-panel')
  const thing = (name: string) => trade.locator('label.thing', { hasText: name })
  await expect(thing('Phố Tan Ca')).toContainText(/1 nhà, 260\sCR/)
  await expect(thing('Phố Bóc Phốt')).toContainText(/2 nhà, 560\sCR/)
  for (const name of ['Phố Tan Ca', 'Phố Bóc Phốt', 'Làng Drama']) await thing(name).locator('input').check()
  await a.getByTestId('trade-give-credits').fill('600')
  await expect(trade).toContainText('Nhà đi theo đất.')
  await expect(a.getByTestId('propose-trade')).toBeEnabled()
})
