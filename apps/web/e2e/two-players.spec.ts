import { expect } from '@playwright/test'
import { chooseOrder, clickIfEnabled, createRoom, openTwoPlayers, readyBoth, rollOrder, test } from './helpers'

test('CN-02/AC-07: tung rồi Kết thúc lượt, lượt sang người kia, hai bên thấy cùng kết quả', async ({ browser }) => {
  test.setTimeout(180_000)
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], { reducedMotion: 'no-preference' })
  const { mover, other } = await chooseOrder(a, b)
  await expect(other.getByTestId('roll')).toBeDisabled()

  // Tung tới khi hết lượt tung (ra đôi thì tung tiếp), rồi Kết thúc lượt.
  // Đứng ô chưa ai mua (CN-03) thì bỏ qua.
  await expect
    .poll(
      async () => {
        if ((await mover.getByTestId('end-turn').count()) > 0) return true
        await clickIfEnabled(mover.getByTestId('decline'))
        await clickIfEnabled(mover.getByTestId('card-0'))
        await clickIfEnabled(mover.getByTestId('go-jail'))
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
  await expect(mover.getByTestId('roll')).toHaveText(/^Chờ (Kinh|Muc)$/)
  await expect(other.getByTestId('last-roll')).toHaveText(rollText!)
  // Mỗi trang để thẻ của mình riêng, nên so theo tập chứ không theo thứ tự.
  const positions = async (p: typeof a) => (await p.getByTestId('position').allTextContents()).sort()
  expect(await positions(other)).toEqual(await positions(mover))
})

test('CN-02/AC-18: chọn xong thứ tự thì rồng tặng mỗi người 50, nên người đi trước có 2.550 CR, người đi sau 2.610 CR', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await readyBoth(a, b)
  await expect(a.getByTestId('order-bonus')).toHaveText('Đi sau thì được bù: mỗi bậc thêm 60 CR đầu ván.')
  await rollOrder(a, b)
  for (const p of [a, b]) await expect.poll(async () => (await p.getByTestId('position').allTextContents()).sort()).toEqual(['ô 00 · 2.550 CR', 'ô 00 · 2.610 CR'])
})

test('CN-24/AC-06: vào ván thì cả hai trang thấy Vòng 1', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await chooseOrder(a, b)
  for (const p of [a, b]) await expect(p.getByTestId('round')).toHaveText('Vòng 1')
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

test('CN-19/AC-12, CN-19/AC-20: đang xóc thì chưa lộ gì, mở cốc thấy số, quân tới nơi mới đổi chỗ đứng', async ({ browser }) => {
  test.setTimeout(120_000)
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], { reducedMotion: 'no-preference' })
  const { mover, other } = await chooseOrder(a, b)
  await expect(mover.getByTestId('roll')).toBeEnabled()
  // Ghi ngay trong trang lúc số vừa hiện: khi đó chỗ đứng vẫn phải là ô cũ.
  for (const page of [mover, other])
    await page.evaluate(() => {
      const w = window as unknown as { atReveal?: string[] }
      new MutationObserver(() => {
        if (!w.atReveal && document.querySelector('.sum')) w.atReveal = [...document.querySelectorAll('[data-testid="position"]')].map((e) => e.textContent!.slice(0, 4))
      }).observe(document.body, { childList: true, subtree: true })
    })
  const start = Date.now()
  await mover.getByTestId('roll').click()
  await expect(mover.getByTestId('roll')).toHaveText('Đang xóc')
  await mover.waitForTimeout(1_200)
  for (const page of [mover, other]) {
    await expect(page.getByTestId('last-roll')).toHaveCount(0)
    await expect(page.getByTestId('position').filter({ hasText: 'ô 00' })).toHaveCount(2)
  }
  for (const page of [mover, other]) await expect(page.getByTestId('last-roll')).toHaveText(/Tung được \d \+ \d/, { timeout: 10_000 })
  expect(Date.now() - start).toBeGreaterThan(2_900)
  for (const page of [mover, other]) {
    await expect(page.getByTestId('position').filter({ hasText: 'ô 00' })).toHaveCount(1, { timeout: 10_000 })
    expect(await page.evaluate(() => (window as unknown as { atReveal?: string[] }).atReveal)).toEqual(['ô 00', 'ô 00'])
  }
})
