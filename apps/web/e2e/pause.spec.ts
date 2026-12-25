import { expect } from '@playwright/test'
import { chooseOrder, openTwoPlayers, test } from './helpers'

test('CN-12/AC-04: mở ván ở trình duyệt khác thì lấy ghế, trang cũ mất quyền', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await chooseOrder(a, b)
  const errors: string[] = []
  a.on('pageerror', (e) => errors.push(e.message))
  const again = await (await browser.newContext()).newPage()
  await again.goto(a.url().includes('name=') ? a.url() : `${a.url()}&name=Kinh`)

  await expect(again.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(again.getByText('Kinh (bạn)')).toBeVisible()
  await expect(a.getByTestId('seat-moved')).toContainText('Ghế của bạn đang được dùng ở nơi khác')
  await expect(a.getByTestId('take-back')).toHaveText('Chơi ở đây')
  await expect(b.getByTestId('player')).toHaveCount(2)
  await expect(b.getByTestId('players')).not.toContainText('mất kết nối')
  expect(errors).toEqual([])

  await a.getByTestId('take-back').click()
  // Trang nạp lại từ đầu, lúc đó có ba bàn 3D cùng vẽ bằng CPU.
  await expect(a.getByText('Kinh (bạn)')).toBeVisible({ timeout: 20_000 })
  await expect(again.getByTestId('seat-moved')).toBeVisible()
})

test('CN-12/AC-05: cả hai đồng ý thì lưu và tạm dừng, Chơi tiếp thì lượt giữ nguyên', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  const { mover, other } = await chooseOrder(a, b)
  await a.getByTestId('tab-menu').click()
  await a.getByTestId('request-pause').click()
  await expect(b.getByTestId('vote')).toContainText('Kinh đề nghị lưu và tạm dừng (1/2 đồng ý)')
  await b.getByTestId('vote-yes').click()
  for (const p of [a, b]) {
    await expect(p.getByTestId('pause-banner')).toHaveText('Ván đã lưu và tạm dừng')
    await expect(p.getByTestId('roll')).toBeDisabled()
  }

  await b.getByTestId('resume').click()
  for (const p of [a, b]) {
    await expect(p.getByTestId('pause-banner')).toHaveCount(0)
    await expect(p.getByTestId('phase')).toHaveText('Đang chơi')
  }
  await expect(mover.getByTestId('roll')).toHaveText('Tung xúc xắc')
  await expect(mover.getByTestId('roll')).toBeEnabled()
  await expect(other.getByTestId('roll')).toHaveText(/^Chờ (Kinh|Muc)$/)
})

test('CN-12/AC-06: bỏ cuộc khi còn hai người thì người kia thắng', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await chooseOrder(a, b)
  await a.getByTestId('tab-menu').click()
  await a.getByTestId('surrender').click()
  await a.getByTestId('surrender-confirm').click()
  for (const p of [a, b]) {
    await expect(p.getByTestId('phase')).toHaveText('Ván đã kết thúc')
  }
  await expect(a.getByTestId('winner')).toHaveText('Muc thắng!')
  await expect(b.getByTestId('winner')).toHaveText('Bạn thắng!')
})
