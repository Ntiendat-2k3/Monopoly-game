import { expect } from '@playwright/test'
import { openGame, stage, test } from './helpers'

const RENT_LINE = /^Kinh trả Muc ([\d.]+)\sCR thuê (.+?)( · .*)?$/

test('CN-04/AC-04: đứng lô của người kia thì hai trang thấy cùng dòng thu thuê', async ({ browser }) => {
  // Kinh đứng ngay trước dãy đất của Muc; tung thật, chỉ tổng 8 và 11 là không trúng ô nào.
  const owners = Object.fromEntries([24, 25, 26, 27, 28, 29, 31, 32, 34].map((tile) => [tile, 'Muc']))
  const before = { turn: 'Kinh', turnStep: 'roll', players: { Kinh: { position: 22, credits: 2000, doubles: 0, signalLost: false } } }
  const { a, b } = await openGame(browser, { ...before, owners })
  await expect(async () => {
    // Lần trước trượt thì đưa Kinh về chỗ cũ, đợi trang nhận rồi mới tung.
    const start = a.getByTestId('position').filter({ hasText: 'ô 22' })
    if ((await start.count()) === 0) await stage(a, before)
    await expect(start).toHaveCount(1)
    await expect(a.getByTestId('roll')).toHaveText('Tung xúc xắc')
    await a.getByTestId('roll').click()
    await expect(a.getByTestId('last-rent')).toHaveCount(1, { timeout: 1500 })
  }).toPass({ timeout: 25_000 })

  // Cả hai trang thấy cùng dòng "<người đứng> trả <chủ> <N> CR thuê <tên ô>".
  await expect(a.getByTestId('last-rent')).toHaveText(RENT_LINE)
  const text = (await a.getByTestId('last-rent').textContent())!
  await expect(b.getByTestId('last-rent')).toHaveText(text)

  // Dòng của chủ trong bảng người chơi có tên ô đó.
  const tile = RENT_LINE.exec(text)![2]!
  for (const p of [a, b]) await expect(p.getByTestId('player').filter({ hasText: 'Muc' }).getByTestId('owned')).toContainText(tile)
})
