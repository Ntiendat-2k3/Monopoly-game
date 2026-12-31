import { expect, type Page } from '@playwright/test'
import { PHONE, chooseOrder, openGame, openTwoPlayers, test } from './helpers'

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

test('CN-25/AC-26: chữ không bôi đen được, không có bảng chuột phải; ô nhập vẫn chọn chữ được, nút chép link vẫn chép', async ({ browser }) => {
  const { a } = await openTwoPlayers(browser)
  const marked = () => a.evaluate(() => getSelection()!.toString().trim())
  await a.keyboard.press('Control+A')
  expect(await marked()).toBe('')
  const code = (await a.getByTestId('player').first().boundingBox())!
  await a.mouse.dblclick(code.x + code.width / 2, code.y + code.height / 2)
  expect(await marked()).toBe('')
  const blocked = (html: string) =>
    a.evaluate((html) => {
      const el = document.body.appendChild(document.createElement(html))
      const stopped = !el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
      const select = getComputedStyle(el).userSelect
      el.remove()
      return [stopped, select]
    }, html)
  expect(await blocked('p')).toEqual([true, 'none'])
  expect(await blocked('input')).toEqual([false, 'text'])
  await a.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await a.getByRole('button', { name: /chép/i }).first().click()
  await expect.poll(() => a.evaluate(() => navigator.clipboard.readText())).toContain('/?room=')
})

test('CN-25/AC-02: phòng chờ trên điện thoại hiện biệt danh, nút Sẵn sàng trong tầm ngón cái', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['M1', 'M2'], PHONE)
  await expect(a.getByTestId('chosen-name')).toHaveText('Kính Coong')
  await a.getByTestId('pick-song').click()
  await expect(a.getByTestId('chosen-name')).toHaveText('Sóng Yếu')
  await expect(a.getByText('Đeo tai nghe để khỏi nghe đòi nợ')).toBeVisible()
  expect(await inThumbZone(a, 'start-game')).toBe(true)
  expect(await inThumbZone(b, 'ready')).toBe(true)
  await expect(b.getByTestId('chosen-name')).toHaveText('Mực Một Nắng')
  for (const id of ['copy-invite', 'room-code']) await expect(b.getByTestId(id)).toBeInViewport({ ratio: 1 })
  expect(await fitsWidth(a)).toBe(true)
})

test('CN-25/AC-03, CN-25/AC-13: có người đứng ở ô chưa ai mua thì bàn phóng vào ô đó, xong thì về toàn bàn', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'buy', players: { Kinh: { position: 16 } } })
  for (const p of [a, b]) await expect(view(p)).toHaveAttribute('aria-label', 'Xem toàn bàn')
  await expect(b.getByTestId('offer')).toHaveCount(0)
  expect(await inThumbZone(a, 'buy')).toBe(true)
  // CN-25/AC-13: cách đang chọn có viền đậm, giá trên nút chính đổi theo.
  const border = (i: number) => a.getByTestId(`choice-${i}`).evaluate((el) => getComputedStyle(el).borderColor)
  await a.getByTestId('choice-0').click()
  await expect(a.getByTestId('buy')).toHaveText('Mua đất 180 CR')
  const [on, off] = [await border(0), await border(1)]
  expect(on).toBe('rgb(43, 35, 80)')
  expect(off).not.toBe(on)
  await a.getByTestId('choice-1').click()
  await expect(a.getByTestId('buy')).toHaveText('Mua và xây 280 CR')
  expect([await border(0), await border(1)]).toEqual([off, on])
  await a.getByTestId('buy').click()
  for (const p of [a, b]) await expect(view(p)).toHaveAttribute('aria-label', 'Về ô đang đứng', { timeout: 10_000 })
})

test('CN-25/AC-24, CN-25/AC-25: máy tính phóng nhẹ vào ô đang mua, xong thì về toàn bàn; nút gần xa đổi qua lại', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'buy', players: { Kinh: { position: 16 } } })
  await a.setViewportSize({ width: 1366, height: 768 })
  await b.setViewportSize({ width: 1366, height: 768 })
  const gap = async (p: Page) => {
    const [from, to] = [await p.locator('.tile-label').nth(16).boundingBox(), await p.locator('.tile-label').nth(18).boundingBox()]
    return Math.hypot(from!.x - to!.x, from!.y - to!.y)
  }
  for (const p of [a, b]) await expect(view(p)).toHaveAttribute('aria-label', 'Xem toàn bàn')
  // Đo khi máy quay đã dừng hẳn: đang phóng dở thì số gốc nhỏ hơn thật.
  let near = 0
  await expect
    .poll(async () => {
      const before = near
      near = await gap(a)
      return near > 130 && Math.abs(near - before) < 0.5
    }, { intervals: [250] })
    .toBe(true)
  // Ô đang chào bán không nằm dưới thẻ mua.
  const [tile, card] = [(await a.locator('.tile-label').nth(16).boundingBox())!, (await a.getByTestId('offer').boundingBox())!]
  expect(tile.x + tile.width).toBeLessThan(card.x)
  await a.getByTestId('buy').click()
  for (const p of [a, b]) await expect(view(p)).toHaveAttribute('aria-label', 'Về ô đang đứng', { timeout: 10_000 })
  await expect.poll(async () => near / (await gap(a))).toBeCloseTo(1.8, 1)
  await view(a).click()
  await expect.poll(async () => near / (await gap(a))).toBeCloseTo(1, 1)
  await view(a).click()
  await expect.poll(async () => near / (await gap(a))).toBeCloseTo(1.8, 1)
})

test('CN-25/AC-04: nút góc phải phóng vào ô mình đứng rồi về toàn bàn', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['M5', 'M6'], PHONE)
  await chooseOrder(a, b)
  await expect(a.getByTestId('board-notice')).toHaveCount(0, { timeout: 20_000 })
  const start = a.locator('.tile-label').first()
  const x = async () => (await start.boundingBox())!.x
  await view(a).click()
  await expect(view(a)).toHaveAttribute('aria-label', 'Xem toàn bàn')
  // Phóng vào thì ô kề cách xa hẳn ra.
  const gap = async () => Math.abs((await a.locator('.tile-label').nth(3).boundingBox())!.x - (await x()))
  await expect.poll(gap).toBeGreaterThan(190)
  await view(a).click()
  await expect(view(a)).toHaveAttribute('aria-label', 'Về ô đang đứng')
  await expect.poll(gap).toBeLessThan(120)
})

test('CN-25/AC-10, CN-25/AC-11, CN-25/AC-12: phần giữa màn hình để nhìn bàn, bảng mở rồi đóng được', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['M9', 'M10'], PHONE)
  const { mover } = await chooseOrder(a, b)
  await expect(mover.getByTestId('board-notice')).toHaveCount(0, { timeout: 20_000 })
  const log = mover.getByTestId('tab-log')
  const top = (await mover.locator('.players').boundingBox())!
  const nav = (await log.boundingBox())!
  expect(nav.y - (top.y + top.height)).toBeGreaterThanOrEqual(844 * 0.7)
  await expect(mover.locator('.hud .figure')).toHaveCount(0)

  // Cạnh dưới nằm ngang; từ mép ngoài ô 00 tới mép ngoài ô 10 (12 đơn vị, hai tâm cách 10,5) rộng ít nhất 90% bề ngang.
  const label = async (i: number) => (await mover.locator('.tile-label').nth(i).boundingBox())!
  const middle = (r: { x: number; y: number; width: number; height: number }) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })
  await expect.poll(async () => middle(await label(0)).x - middle(await label(10)).x).toBeGreaterThanOrEqual((390 * 0.9 * 10.5) / 12)
  expect(Math.abs(middle(await label(1)).y - middle(await label(9)).y)).toBeLessThan(2)

  await log.click()
  await expect(mover.locator('.log')).toBeVisible()
  await expect(log).toBeHidden()
  expect(await inThumbZone(mover, 'roll')).toBe(true)
  await mover.getByTestId('close-panel').click()
  await expect(mover.locator('.log')).toBeHidden()
  await expect(log).toBeVisible()
})

test('CN-25/AC-07: giao dịch hai nửa, đề nghị gửi đi thì người kia thấy', async ({ browser }) => {
  const { a: mover, b: other } = await openGame(browser, { owners: { 14: 'Kinh', 27: 'Muc' } })
  await mover.getByTestId('tab-trade').click()
  const trade = mover.getByTestId('trade-panel')
  await expect(trade.getByRole('heading', { name: 'Muc đưa' })).toBeVisible()
  await expect(trade.getByRole('heading', { name: 'Bạn đưa' })).toBeVisible()
  await expect(trade.locator('.figure')).toHaveCount(2)
  await expect(mover.getByTestId('propose-trade')).toBeDisabled()
  // Không còn dòng tiền mặt (CN-37/AC-07).
  await expect(trade).not.toContainText('Tiền mặt')
  await trade.locator('label.thing', { hasText: 'Phố Bóc Phốt' }).locator('input').check()
  await mover.getByTestId('price-27').fill('200')
  await expect(trade).toContainText(/còn lại [\d.]+\sCR/)
  expect(await fitsWidth(mover)).toBe(true)
  await mover.getByTestId('propose-trade').click()
  await expect(other.getByTestId('trade-offer')).toContainText(/Phố Bóc Phốt \(200\sCR\)/)
})

/** Khung của một phần tử, tính từ bốn mép màn hình. */
async function edges(page: Page, target: ReturnType<Page['locator']>) {
  const { width, height } = page.viewportSize()!
  const r = (await target.boundingBox())!
  return { left: r.x, top: r.y, right: width - r.x - r.width, bottom: height - r.y - r.height, width: r.width, height: r.height }
}
function near(actual: Record<string, number>, expected: Record<string, number>) {
  for (const [k, v] of Object.entries(expected)) expect(Math.abs(actual[k]! - v), `${k}: ${actual[k]} so với ${v}`).toBeLessThanOrEqual(4)
}

test('CN-25/AC-14: điện thoại, các khối đúng chỗ của bản mẫu', async ({ browser }) => {
  const { a } = await openGame(browser, {})
  near(await edges(a, a.locator('.players')), { left: 10, top: 10, height: 46 })
  near(await edges(a, a.getByTestId('tab-menu')), { right: 10, top: 10, width: 46, height: 46 })
  near(await edges(a, view(a)), { right: 10, top: 66, width: 46, height: 46 })
  const [trade, loan] = [await edges(a, a.getByTestId('tab-trade')), await edges(a, a.getByTestId('tab-loan'))]
  near(trade, { left: 10, height: 44 })
  near({ gap: loan.left - trade.left - trade.width }, { gap: 8 })
  near(await edges(a, a.locator('.moves')), { left: 10, right: 10, bottom: 28, height: 60 })
  near(await edges(a, a.locator('.mine')), { width: 128 })
})

test('CN-25/AC-15: máy tính, các khối đúng chỗ của bản mẫu', async ({ browser }) => {
  const { a } = await openGame(browser, {}, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  near(await edges(a, a.locator('.players li').first()), { left: 28, top: 28, width: 136 })
  near(await edges(a, a.locator('.deck')), { right: 28, bottom: 32, width: 400 })
})
