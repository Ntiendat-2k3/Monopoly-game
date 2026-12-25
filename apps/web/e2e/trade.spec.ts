import { expect } from '@playwright/test'
import { PHONE, openGame, test } from './helpers'

const table = { owners: { 1: 'Muc', 14: 'Muc', 34: 'Kinh', 5: 'Kinh' }, levels: { 1: 1, 14: 1 } }

test('CN-34/AC-11: chọn ô là điền nguyên giá, tăng giảm ngay trên dòng, 0 là tặng', async ({ browser }) => {
  const { a } = await openGame(browser, table)
  await a.getByTestId('tab-trade').click()
  const trade = a.getByTestId('trade-panel')
  const row = (name: string) => trade.locator('.row', { hasText: name })
  await row('Xóm Mì Gói').locator('[type=checkbox]').check()
  await expect(a.getByTestId('price-1')).toHaveValue('110')
  await expect(a.getByTestId('price-note-1')).toHaveText('nguyên giá')
  expect(await a.getByTestId('price-1').evaluate((el) => getComputedStyle(el).color !== getComputedStyle(el).backgroundColor)).toBe(true)
  await expect(a.getByTestId('trade-net')).toHaveText(/^Bạn trả Muc 110\sCR\./)

  // Nút nằm cùng dòng với tên ô, đủ to để bấm, không tràn ngang.
  const [name, up] = [(await row('Xóm Mì Gói').locator('strong').boundingBox())!, (await a.getByTestId('price-up-1').boundingBox())!]
  expect(up.y).toBeLessThan(name.y + name.height)
  expect(up.x).toBeGreaterThan(name.x + name.width)
  expect(Math.min(up.width, up.height)).toBeGreaterThanOrEqual(43.5)
  expect(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  await a.getByTestId('price-up-1').click()
  await expect(a.getByTestId('price-1')).toHaveValue('120')
  await expect(a.getByTestId('price-note-1')).toHaveText('đắt hơn 9%')
  await a.getByTestId('price-1').fill('55')
  await expect(a.getByTestId('price-note-1')).toHaveText('rẻ hơn 50%')
  await a.getByTestId('price-1').fill('0')
  await expect(a.getByTestId('price-note-1')).toHaveText('Tặng')
  await expect(a.getByTestId('trade-net')).toHaveText(/^Không ai phải bù tiền\./)

  // Đưa lại một ô thì hai bên tự bù trừ; bỏ chọn rồi chọn lại là về nguyên giá.
  await row('Xóm Mì Gói').locator('[type=checkbox]').uncheck()
  await row('Xóm Mì Gói').locator('[type=checkbox]').check()
  await row('Bến Lỡ Chuyến').locator('[type=checkbox]').check()
  await expect(a.getByTestId('trade-net')).toHaveText(/^Muc trả bạn 90\sCR\./)
})

test('CN-34/AC-12: người nhận thấy giá từng ô, trả giá lại; người gửi gật thì tiền theo giá mới', async ({ browser }) => {
  const { a, b } = await openGame(browser, table)
  await a.getByTestId('tab-trade').click()
  await a.getByTestId('trade-panel').locator('.row', { hasText: 'Xóm Mì Gói' }).locator('[type=checkbox]').check()
  await a.getByTestId('price-1').fill('80')
  await a.getByTestId('propose-trade').click()

  await expect(b.getByTestId('trade-offer')).toContainText(/lấy Xóm Mì Gói \(80\sCR\)/)
  await expect(b.getByTestId('offer-net')).toHaveText(/^Kinh trả bạn 80\sCR$/)
  await b.getByTestId('counter-trade').click()
  await expect(b.getByTestId('trade-panel').getByRole('heading', { name: 'Trả giá với Kinh' })).toBeAttached()
  await expect(b.getByTestId('price-1')).toHaveValue('80')
  await b.getByTestId('price-1').fill('150')
  await b.getByTestId('propose-trade').click()
  await expect(b.getByTestId('trade-panel')).toHaveCount(0)

  await expect(a.getByTestId('trade-offer')).toContainText(/Muc trả giá với Kinh: đưa Xóm Mì Gói \(150\sCR\)/)
  await expect(a.getByTestId('offer-net')).toHaveText(/^Bạn trả Muc 150\sCR$/)
  const credits = a.getByTestId('player').filter({ hasText: 'Kinh (bạn)' })
  await a.getByTestId('accept-trade').click()
  await expect(a.getByTestId('trade-offer')).toHaveCount(0)
  await expect(credits).toContainText('2.350')
})

test('CN-34/AC-13: đang mở màn trả giá mà đề nghị bị rút thì màn tự đóng', async ({ browser }) => {
  const { a, b } = await openGame(browser, table, PHONE)
  await a.getByTestId('tab-trade').click()
  await a.getByTestId('trade-panel').locator('.row', { hasText: 'Xóm Mì Gói' }).locator('[type=checkbox]').check()
  await a.getByTestId('propose-trade').click()
  await b.getByTestId('counter-trade').click()
  await expect(b.getByTestId('trade-panel')).toBeVisible()
  await a.getByTestId('cancel-trade').click()
  await expect(b.getByTestId('trade-panel')).toHaveCount(0)
})
