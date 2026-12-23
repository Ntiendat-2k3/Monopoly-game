import { expect, test, type BrowserContextOptions, type Page } from '@playwright/test'
import { chooseOrder, clickIfEnabled, openTwoPlayers } from './helpers'

const PHONE: BrowserContextOptions = { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }

const fitsWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
/** Nút nằm trọn trong một phần tư dưới của màn hình: ngón cái với tới. */
async function inThumbZone(page: Page, testId: string) {
  const box = (await page.getByTestId(testId).boundingBox())!
  return box.y >= 844 * 0.75 && box.y + box.height <= 844
}
/** Nhãn nút góc phải cho biết bàn đang phóng vào ô hay toàn cảnh. */
const view = (page: Page) => page.getByTestId('fit-board')

test('CN-25/AC-01: màn đăng nhập trên điện thoại đủ tên game và hai cách vào', async ({ browser }) => {
  const page = await (await browser.newContext(PHONE)).newPage()
  // Máy thử không đặt Supabase: điền địa chỉ giả để trang đi vào nhánh đăng nhập thật.
  await page.route(/\/src\/net\/auth\.ts/, async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replaceAll('import.meta.env.VITE_SUPABASE_URL', '"http://localhost:1"')
      .replaceAll('import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY', '"thu"')
    await route.fulfill({ response, body })
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Cháy Túi' })).toBeVisible()
  await expect(page).toHaveTitle('Cháy Túi')
  for (const el of [page.getByRole('button', { name: 'Đăng nhập bằng Google' }), page.getByLabel('Email'), page.getByRole('button', { name: 'Gửi link đăng nhập' })])
    await expect(el).toBeInViewport({ ratio: 1 })
  expect(await fitsWidth(page)).toBe(true)
})

test('CN-25/AC-02: phòng chờ trên điện thoại hiện biệt danh, nút Sẵn sàng trong tầm ngón cái', async ({ browser }) => {
  const { a } = await openTwoPlayers(browser, ['M1', 'M2'], PHONE)
  await expect(a.getByTestId('chosen-name')).toHaveText('Kính Coong')
  await a.getByTestId('pick-song').click()
  await expect(a.getByTestId('chosen-name')).toHaveText('Sóng Yếu')
  await expect(a.getByText('Đeo tai nghe để khỏi nghe đòi nợ')).toBeVisible()
  expect(await inThumbZone(a, 'ready')).toBe(true)
  expect(await fitsWidth(a)).toBe(true)
})

test('CN-25/AC-03: có người đứng ở lô chưa chủ thì bàn phóng vào ô đó, xong thì về toàn bàn', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['M3', 'M4'], PHONE)
  await chooseOrder(a, b)
  await expect(view(a)).toHaveAttribute('aria-label', 'Về ô đang đứng')
  let mover: Page | undefined
  await expect
    .poll(
      async () => {
        for (const p of [a, b]) {
          if ((await p.getByTestId('buy').count()) > 0) return !!(mover = p)
          await clickIfEnabled(p.getByTestId('end-turn'))
          await clickIfEnabled(p.getByTestId('roll'))
        }
        return false
      },
      { timeout: 40_000, intervals: [300] },
    )
    .toBe(true)
  for (const p of [a, b]) await expect(view(p)).toHaveAttribute('aria-label', 'Xem toàn bàn')
  const lot = /^Mua (.+) · \d+ CR$/.exec((await mover!.locator('.buy > p').textContent())!.trim())![1]!
  await expect(mover!.getByTestId('offer')).toContainText(lot)
  expect(await inThumbZone(mover!, 'buy')).toBe(true)
  await mover!.getByTestId('buy').click()
  for (const p of [a, b]) await expect(view(p)).toHaveAttribute('aria-label', 'Về ô đang đứng')
})

test('CN-25/AC-04: nút góc phải phóng vào ô mình đứng rồi về toàn bàn', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['M5', 'M6'], PHONE)
  await chooseOrder(a, b)
  await expect(a.getByTestId('board-notice')).toHaveCount(0, { timeout: 20_000 })
  const start = a.locator('.tile-label').first()
  const x = async () => (await start.boundingBox())!.x
  await view(a).click()
  await expect(view(a)).toHaveAttribute('aria-label', 'Xem toàn bàn')
  // Ô 00 ở góc dưới: phóng vào thì ô kề nó cách xa hẳn ra.
  const gap = async () => Math.abs((await a.locator('.tile-label').nth(3).boundingBox())!.x - (await x()))
  await expect.poll(gap).toBeGreaterThan(130)
  await view(a).click()
  await expect(view(a)).toHaveAttribute('aria-label', 'Về ô đang đứng')
  await expect.poll(gap).toBeLessThan(110)
})

test('CN-25/AC-07: giao dịch hai nửa, đề nghị gửi đi thì người kia thấy', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['M7', 'M8'], PHONE)
  const { mover, other } = await chooseOrder(a, b)
  await mover.getByTestId('tab-trade').click()
  const trade = mover.getByTestId('trade-panel')
  await expect(trade.getByRole('heading', { name: /^M[78] đưa$/ })).toBeVisible()
  await expect(trade.getByRole('heading', { name: 'Bạn đưa' })).toBeVisible()
  await expect(trade.locator('.figure')).toHaveCount(2)
  await expect(mover.getByTestId('propose-trade')).toBeDisabled()
  await mover.getByTestId('trade-give-credits').fill('200')
  await expect(trade).toContainText('còn lại 1300 CR')
  expect(await fitsWidth(mover)).toBe(true)
  await mover.getByTestId('propose-trade').click()
  await expect(other.getByTestId('trade-offer')).toContainText('đưa 200 CR')
})
