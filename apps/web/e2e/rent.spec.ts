import { expect, test, type Page } from '@playwright/test'
import { chooseOrder, clickIfEnabled, openTwoPlayers } from './helpers'

const NAMES: [string, string] = ['Kinh', 'Muc']
const RENT_LINE = /^(Kinh|Muc) trả (Kinh|Muc) (\d+) CR thuê (.+?)( · .*)?$/

test('CN-04/AC-04: đứng lô của người kia thì hai trang thấy cùng dòng thu thuê', async ({ browser }) => {
  test.setTimeout(120_000)
  // Phải tung nhiều lần, mà trình duyệt test vẽ bằng CPU: bỏ hoạt ảnh cho khỏi quá giờ.
  const { a, b } = await openTwoPlayers(browser, NAMES, { reducedMotion: 'reduce' })
  await chooseOrder(a, b)

  // Mỗi bên mua mọi lô gặp được, chơi tiếp tới khi có người đứng lô của người kia.
  const hasRent = async (p: Page) => (await p.getByTestId('last-rent').count()) > 0
  await expect
    .poll(
      async () => {
        if ((await hasRent(a)) || (await hasRent(b))) return true
        for (const p of [a, b]) {
          await clickIfEnabled(p.getByTestId('buy'))
          await clickIfEnabled(p.getByTestId('pass-bid'))
          await clickIfEnabled(p.getByTestId('end-turn'))
          await clickIfEnabled(p.getByTestId('roll'))
        }
        return false
      },
      { timeout: 90_000, intervals: [300] },
    )
    .toBe(true)

  // Cả hai trang thấy cùng dòng "<người đứng> trả <chủ> <N> CR thuê <tên ô>".
  await expect(a.getByTestId('last-rent')).toHaveText(RENT_LINE)
  const text = (await a.getByTestId('last-rent').textContent())!
  await expect(b.getByTestId('last-rent')).toHaveText(text)
  const [, payer, owner, , tile] = RENT_LINE.exec(text)!
  expect(payer).not.toBe(owner)
  expect(NAMES).toContain(owner)

  // Dòng của chủ trong bảng người chơi có tên ô đó.
  for (const p of [a, b]) {
    await expect(p.getByTestId('player').filter({ hasText: owner! }).getByTestId('owned')).toContainText(tile!)
  }
})
