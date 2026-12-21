import { expect, test, type Locator } from '@playwright/test'

/** Bấm nút nếu đang có và đang bật; nút biến mất giữa chừng (state vừa đổi) thì bỏ qua. */
async function clickIfEnabled(button: Locator) {
  if ((await button.count()) === 0 || !(await button.isEnabled())) return
  await button.click({ timeout: 1_000 }).catch(() => {})
}

test('CN-02/AC-07: tung rồi Kết thúc lượt, lượt sang người kia, hai bên thấy cùng kết quả', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()

  await a.goto('/?name=Kinh')
  await expect(a.getByTestId('status')).toHaveText('Đã kết nối')
  await b.goto('/?name=Muc')
  await expect(b.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(a.getByTestId('player')).toHaveCount(2)
  await expect(b.getByTestId('player')).toHaveCount(2)

  // Chọn người đi trước: xúc xắc ngẫu nhiên, hoà thì phải tung lại.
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

  // Người tới lượt có nút tung bật; người kia thấy "Chờ lượt".
  const labels = async () => [await a.getByTestId('roll').textContent(), await b.getByTestId('roll').textContent()]
  await expect.poll(async () => (await labels()).sort()).toEqual(['Chờ lượt', 'Tung xúc xắc'])
  const aMoves = (await labels())[0] === 'Tung xúc xắc'
  const [mover, other] = aMoves ? [a, b] : [b, a]
  await expect(other.getByTestId('roll')).toBeDisabled()

  // Tung tới khi hết lượt tung (ra đôi thì tung tiếp), rồi Kết thúc lượt.
  await expect
    .poll(
      async () => {
        if ((await mover.getByTestId('end-turn').count()) > 0) return true
        await clickIfEnabled(mover.getByTestId('roll'))
        return false
      },
      { timeout: 15_000, intervals: [300] },
    )
    .toBe(true)
  const rollText = await mover.getByTestId('last-roll').textContent()
  await expect(other.getByTestId('last-roll')).toHaveText(rollText!)
  await mover.getByTestId('end-turn').click()

  // Lượt sang người kia; hai bên thấy cùng lần tung và cùng vị trí.
  await expect(other.getByTestId('roll')).toBeEnabled()
  await expect(other.getByTestId('roll')).toHaveText('Tung xúc xắc')
  await expect(mover.getByTestId('roll')).toBeDisabled()
  await expect(mover.getByTestId('roll')).toHaveText('Chờ lượt')
  await expect(other.getByTestId('last-roll')).toHaveText(rollText!)
  const positions = await mover.getByTestId('position').allTextContents()
  await expect(other.getByTestId('position')).toHaveText(positions)
})

test('tải lại trang giữ ghế cũ', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage()
  await page.goto('/?name=Song')
  await expect(page.getByTestId('status')).toHaveText('Đã kết nối')
  const before = await page.getByTestId('player').count()
  await page.reload()
  await expect(page.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(page.getByText('Song (bạn)')).toBeVisible()
  await expect(page.getByTestId('player')).toHaveCount(before)
})
