import { expect, type Page } from '@playwright/test'
import { chooseOrder, clickIfEnabled, openTwoPlayers, test } from './helpers'

/** CR của một người, đọc từ dòng của họ trong bảng người chơi ("ô 06 · 1440 CR"). */
async function creditsOf(page: Page, name: string) {
  const text = await page.getByTestId('player').filter({ hasText: name }).getByTestId('position').textContent()
  return Number(/· (\d+) CR/.exec(text ?? '')?.[1])
}

test('CN-03/AC-03: từ chối mua thì hai bên đấu giá kín, giá cao trúng, thành chủ lô', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await chooseOrder(a, b)

  // Chơi qua các lượt tới khi người tới lượt đứng một lô vô chủ (có nút "Không mua").
  let decider: Page | undefined
  await expect
    .poll(
      async () => {
        for (const p of [a, b]) {
          if ((await p.getByTestId('decline').count()) > 0) {
            decider = p
            return true
          }
        }
        for (const p of [a, b]) {
          await clickIfEnabled(p.getByTestId('end-turn'))
          await clickIfEnabled(p.getByTestId('roll'))
        }
        return false
      },
      { timeout: 30_000, intervals: [300] },
    )
    .toBe(true)
  const rival = decider === a ? b : a
  const rivalName = rival === b ? 'Muc' : 'Kinh'
  const offer = await decider!.locator('.buy > p').textContent()
  const lot = /^Mua (.+) · \d+ CR$/.exec(offer ?? '')?.[1]
  expect(lot).toBeTruthy()
  const rivalBefore = await creditsOf(a, rivalName)

  // Người tới lượt bấm "Không mua": cả hai thấy khung đấu giá của lô đó.
  await decider!.getByTestId('decline').click()
  await expect(a.getByTestId('auction')).toContainText(`Đấu giá ${lot}`)
  await expect(b.getByTestId('auction')).toContainText(`Đấu giá ${lot}`)

  // Người vừa từ chối vẫn được đấu: bỏ 10; người kia bỏ 20.
  await decider!.getByTestId('bid-amount').fill('10')
  await decider!.getByTestId('bid').click()
  await expect(decider!.getByTestId('auction')).toContainText('Đã gửi, chờ người khác')
  await rival.getByTestId('bid-amount').fill('20')
  await rival.getByTestId('bid').click()

  // Giá cao trúng: cả hai thấy kết quả; người trúng bớt 20 CR và có tên lô trong dòng của mình.
  for (const p of [a, b]) {
    await expect(p.getByTestId('auction-result')).toContainText(`${rivalName} trúng ${lot} với 20 CR`)
    await expect(p.getByTestId('player').filter({ hasText: rivalName }).getByTestId('owned')).toContainText(lot!)
  }
  expect(await creditsOf(a, rivalName)).toBe(rivalBefore - 20)
  expect(await creditsOf(b, rivalName)).toBe(rivalBefore - 20)
})
