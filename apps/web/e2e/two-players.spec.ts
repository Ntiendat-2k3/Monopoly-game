import { expect } from '@playwright/test'
import { chooseOrder, clickIfEnabled, createRoom, openTwoPlayers, readyBoth, rollOrder, test } from './helpers'

test('CN-02/AC-07: tung rồi Kết thúc lượt, lượt sang người kia, hai bên thấy cùng kết quả', async ({ browser }) => {
  test.setTimeout(180_000)
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], { reducedMotion: 'no-preference' })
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
      { timeout: 60_000, intervals: [300] },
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
  // Mỗi trang để thẻ của mình riêng, nên so theo tập chứ không theo thứ tự.
  const positions = async (p: typeof a) => (await p.getByTestId('position').allTextContents()).sort()
  expect(await positions(other)).toEqual(await positions(mover))
})

test('CN-02/AC-18: chọn xong thứ tự thì người đi trước có 1500 CR, người đi sau 1560 CR', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await readyBoth(a, b)
  await expect(a.getByTestId('order-bonus')).toHaveText('Đi sau thì được bù: mỗi bậc thêm 60 CR đầu ván.')
  await rollOrder(a, b)
  for (const p of [a, b]) await expect.poll(async () => (await p.getByTestId('position').allTextContents()).sort()).toEqual(['ô 00 · 1500 CR', 'ô 00 · 1560 CR'])
})

test('CN-24/AC-06: vào ván thì cả hai trang thấy vòng 1 và báo trước thuê gấp đôi', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await chooseOrder(a, b)
  for (const p of [a, b]) await expect(p.getByTestId('round')).toHaveText('Vòng 1 · từ vòng 30 tiền thuê gấp đôi')
})

test('tải lại trang giữ ghế cũ', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage()
  await createRoom(page, 'Song')
  const before = await page.getByTestId('player').count()
  await page.reload()
  await expect(page.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(page.getByText('Song (bạn)')).toBeVisible()
  await expect(page.getByTestId('player')).toHaveCount(before)
})

test('CN-19/AC-12: đang xóc thì hai trang chưa lộ kết quả, mở cốc mới thấy số', async ({ browser }) => {
  test.setTimeout(120_000)
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], { reducedMotion: 'no-preference' })
  const { mover, other } = await chooseOrder(a, b)
  await expect(mover.getByTestId('roll')).toBeEnabled()
  const start = Date.now()
  await mover.getByTestId('roll').click()
  await expect(mover.getByTestId('roll')).toHaveText('Đang xóc…')
  await mover.waitForTimeout(1_200)
  for (const page of [mover, other]) {
    await expect(page.getByTestId('last-roll')).toHaveCount(0)
    await expect(page.getByTestId('position').filter({ hasText: 'ô 00' })).toHaveCount(2)
  }
  for (const page of [mover, other]) await expect(page.getByTestId('last-roll')).toHaveText(/Tung được \d \+ \d/, { timeout: 10_000 })
  expect(Date.now() - start).toBeGreaterThan(2_900)
})
