import { expect, test } from '@playwright/test'
import { chooseOrder, clickIfEnabled, openTwoPlayers } from './helpers'

test('CN-02/AC-07: tung rồi Kết thúc lượt, lượt sang người kia, hai bên thấy cùng kết quả', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  const { mover, other } = await chooseOrder(a, b)
  await expect(other.getByTestId('roll')).toBeDisabled()

  // Tung tới khi hết lượt tung (ra đôi thì tung tiếp), rồi Kết thúc lượt.
  // Đứng lô vô chủ (CN-03): Không mua, rồi cả hai Bỏ qua đấu giá.
  await expect
    .poll(
      async () => {
        if ((await mover.getByTestId('end-turn').count()) > 0) return true
        await clickIfEnabled(mover.getByTestId('decline'))
        await clickIfEnabled(mover.getByTestId('pass-bid'))
        await clickIfEnabled(other.getByTestId('pass-bid'))
        await clickIfEnabled(mover.getByTestId('roll'))
        return false
      },
      { timeout: 30_000, intervals: [300] },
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
