import { expect, type Browser, type Locator, type Page } from '@playwright/test'

/** Bấm nút nếu đang có và đang bật; nút biến mất giữa chừng (state vừa đổi) thì bỏ qua. */
export async function clickIfEnabled(button: Locator) {
  if ((await button.count()) === 0) return
  // Nút có thể biến mất ngay sau count(): không có thời hạn thì isEnabled chờ tới hết giờ của test.
  if (!(await button.isEnabled({ timeout: 1_000 }).catch(() => false))) return
  await button.click({ timeout: 1_000 }).catch(() => {})
}

/** Hai trang Kinh và Muc cùng phòng, đã kết nối, thấy đủ 2 người. */
export async function openTwoPlayers(browser: Browser): Promise<{ a: Page; b: Page }> {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()
  await a.goto('/?name=Kinh')
  await expect(a.getByTestId('status')).toHaveText('Đã kết nối')
  await b.goto('/?name=Muc')
  await expect(b.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(a.getByTestId('player')).toHaveCount(2)
  await expect(b.getByTestId('player')).toHaveCount(2)
  return { a, b }
}

/** Tung chọn người đi trước tới khi vào ván (hoà thì tung lại); trả trang đang tới lượt. */
export async function chooseOrder(a: Page, b: Page): Promise<{ mover: Page; other: Page }> {
  await expect(a.getByTestId('phase')).toHaveText('Đang chọn người đi trước')
  await expect
    .poll(
      async () => {
        await clickIfEnabled(a.getByTestId('order-roll'))
        await clickIfEnabled(b.getByTestId('order-roll'))
        return a.getByTestId('phase').textContent()
      },
      { timeout: 15_000, intervals: [300] },
    )
    .toBe('Đang chơi')
  await expect(b.getByTestId('phase')).toHaveText('Đang chơi')

  const labels = async () => [await a.getByTestId('roll').textContent(), await b.getByTestId('roll').textContent()]
  await expect.poll(async () => (await labels()).sort()).toEqual(['Chờ lượt', 'Tung xúc xắc'])
  const aMoves = (await labels())[0] === 'Tung xúc xắc'
  return aMoves ? { mover: a, other: b } : { mover: b, other: a }
}
