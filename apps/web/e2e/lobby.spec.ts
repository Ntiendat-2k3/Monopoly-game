import { expect } from '@playwright/test'
import { DISTRICTS, RENT_STEPS, SALARY, START_CREDITS, landSaleValue, lotsIn } from '@benden/rules'
import { PHONE, createRoom, openTwoPlayers, test } from './helpers'

test('CN-25/AC-21: nút Luật chơi ở màn tạo phòng và phòng chờ mở màn đọc luật phủ kín màn hình', async ({ browser }) => {
  const page = await (await browser.newContext(PHONE)).newPage()
  const vn = (n: number) => n.toLocaleString('vi-VN')
  const read = async () => {
    await page.getByTestId('rules').click()
    const rules = page.getByTestId('rules-dialog')
    await expect(rules).toBeVisible()
    expect(await rules.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 })
    const pages = rules.locator('.pages')
    expect(await pages.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    await expect(rules.locator('[data-testid=rules-map] [data-tile]')).toHaveCount(40)
    const lots = DISTRICTS.flatMap(lotsIn)
    await expect(rules.getByTestId('rules-lot')).toHaveText(lots.map((t) => [t.name, ...[t.price, t.rent, ...t.houseRent].map(vn)].join('')))
    const text = (await pages.innerText()).replaceAll('\u00a0', ' ')
    for (const part of [START_CREDITS, SALARY, landSaleValue(14)]) expect(text).toContain(`${vn(part)} CR`)
    await expect(rules.getByTestId('rules-rounds').locator('text')).toHaveText(['×1', 'Từ vòng 1', ...[...RENT_STEPS].reverse().flatMap((s) => [`×${s.factor}`, `Từ vòng ${s.round}`])])
    await rules.getByRole('button', { name: 'Bảng giá' }).click()
    await expect(rules.getByRole('heading', { name: 'Bảng giá các ô đất' })).toBeInViewport()
    await page.getByTestId('rules-close').click()
    await expect(rules).toBeHidden()
  }
  await page.goto('/?name=Kinh')
  await read()
  await createRoom(page, 'Kinh')
  await read()
  await expect(page.getByTestId('start-game')).toBeVisible()
})

test('CN-20/AC-19: chủ phòng chọn được nhân vật mà khách chỉ mới được gán sẵn', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await expect(b.getByTestId('pick-muc')).toHaveAttribute('aria-pressed', 'true')
  await a.getByTestId('pick-muc').click()
  await expect(a.getByTestId('pick-muc')).toHaveAttribute('aria-pressed', 'true')
  await expect(b.getByTestId('pick-kinh')).toHaveAttribute('aria-pressed', 'true')
  // Chủ phòng đã tự chọn thì khách không lấy lại được.
  await expect(b.getByTestId('pick-muc')).toBeDisabled()
  await b.getByTestId('ready').click()
  await expect(a.getByTestId('pick-kinh')).toBeDisabled()
  await a.getByTestId('pick-lua').click()
  await expect(a.getByTestId('pick-lua')).toHaveAttribute('aria-pressed', 'true')
})

test('CN-20/AC-03: chọn nhân vật, khách sẵn sàng rồi chủ phòng bấm Vào game thì ván bắt đầu', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  for (const p of [a, b]) {
    await expect(p.getByTestId('phase')).toHaveText('Phòng chờ')
    await expect(p.getByTestId('empty-seat')).toHaveText(['Ghế trống', 'Ghế trống'])
  }

  await b.getByTestId('pick-song').click()
  for (const p of [a, b]) await expect(p.getByTestId('player').filter({ hasText: 'Muc' })).toContainText('Sóng')

  for (const p of [a, b]) {
    await expect(p.getByTestId('player').filter({ hasText: 'Kinh' })).toContainText('chủ phòng')
    await expect(p.getByTestId('lobby-hint')).toHaveText('Chờ mọi người sẵn sàng (0/1)')
  }
  await expect(a.getByTestId('ready')).toHaveCount(0)
  await expect(b.getByTestId('start-game')).toHaveCount(0)
  await expect(a.getByTestId('start-game')).toHaveText('Vào game')
  await expect(a.getByTestId('start-game')).toBeDisabled()

  await b.getByTestId('ready').click()
  await expect(a.getByTestId('start-game')).toBeEnabled()
  await expect(b.getByTestId('lobby-hint')).toHaveText('Chờ Kinh vào game')
  for (const p of [a, b]) await expect(p.getByTestId('phase')).toHaveText('Phòng chờ')

  await a.getByTestId('start-game').click()
  for (const p of [a, b]) await expect(p.getByTestId('phase')).toHaveText('Đang chọn người đi trước')
})
