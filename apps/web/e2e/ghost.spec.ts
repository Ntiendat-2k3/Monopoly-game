import { expect, type Browser, type BrowserContextOptions } from '@playwright/test'
import { PHONE, openTwoPlayers, stage, test } from './helpers'

/** Ba người, Lua đã cháy túi; đảo đã vỡ và Kinh đang cưỡi rồng, để biết chắc Kinh tới ô nào. */
async function openHaunted(browser: Browser, options: BrowserContextOptions = PHONE) {
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], options)
  const c = await (await browser.newContext(options)).newPage()
  await c.goto(`${await a.getByTestId('invite-link').first().textContent()}&name=Lua`)
  await expect(a.getByTestId('player')).toHaveCount(3)
  await stage(a, {
    phase: 'playing',
    order: ['Kinh', 'Muc'],
    turn: 'Kinh',
    turnStep: 'ride',
    round: 23,
    isle: 'broken',
    players: { Kinh: { credits: 1000, position: 47 }, Muc: { credits: 400, position: 2 }, Lua: { credits: 0, position: 26, bankrupt: true, outBy: 'bankrupt', outRound: 22, place: 3 } },
  })
  for (const p of [a, b, c]) await expect(p.getByTestId('phase')).toHaveText('Đang chơi')
  return { a, b, c }
}

test('CN-40/AC-10: người cháy túi đi ám một ô, ai tới đó thì rơi tiền cho người nghèo nhất, cả bàn đều thấy', async ({ browser }) => {
  const { a, b, c } = await openHaunted(browser)
  await expect(a.getByTestId('haunt')).toHaveCount(0)
  await c.getByTestId('haunt').click()
  await expect(c.getByTestId('haunt-panel')).toContainText('Muc 44%')
  await c.getByTestId('haunt-option-7').click()
  await expect(c.getByTestId('haunt-here')).toHaveText(/Ám Trời Ơi/)
  await c.getByTestId('haunt-here').click()
  await expect(c.getByTestId('haunt')).toHaveText('Chờ vòng sau')
  await expect(c.getByTestId('haunt')).toBeDisabled()

  await a.getByTestId('ride-option-8').click()
  await a.getByTestId('ride-to').click()
  await expect(a.getByTestId('told')).toContainText('Ma Lua hù bạn ở Chợ Trả Giá')
  await expect(b.getByTestId('told')).toContainText('Rơi tiền cho bạn')
  await expect(c.getByTestId('told')).toContainText('Bạn hù Kinh')
  const cash = (p: typeof a) => p.locator('.mine .cash')
  // Kinh qua ô 00 được thêm 250 lương trước khi tới.
  await expect(cash(b)).toContainText('420')
  await expect(cash(a)).toContainText('1.230')
})
