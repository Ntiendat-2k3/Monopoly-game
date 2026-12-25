import { expect, type Browser } from '@playwright/test'
import { PHONE, openGame, openTwoPlayers, stage, test } from './helpers'

/** Ba người cùng bàn, tới lượt Kính. */
async function openTrio(browser: Browser, state: Record<string, unknown>) {
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], PHONE)
  const c = await (await browser.newContext(PHONE)).newPage()
  await c.goto(`${await a.getByTestId('invite-link').textContent()}&name=Song`)
  await expect(a.getByTestId('player')).toHaveCount(3)
  await stage(a, { phase: 'playing', order: ['Kinh', 'Muc', 'Song'], turn: 'Kinh', turnStep: 'roll', round: 1, ...state })
  for (const p of [a, b, c]) await expect(p.getByTestId('phase')).toHaveText('Đang chơi')
  return { a, b, c }
}

const seats = (credits: number, position = 2) => ({ Kinh: { credits: 1000, position }, Muc: { credits, position: 20 }, Song: { credits: 1000, position: 20 } })

test('CN-36/AC-11: rút lá Đòi nợ giùm thì chọn một người, cả bàn thấy ai bị chỉ và tiền đổi', async ({ browser }) => {
  const { a, b, c } = await openTrio(browser, { turnStep: 'card', card: 'hen-xui-15', players: seats(1000) })
  await a.getByTestId('card-0').click()
  await expect(a.getByTestId('card-taken')).toContainText('Chọn một người, họ đưa bạn 150')
  const panel = a.getByTestId('point-panel')
  await expect(panel).toContainText('Đòi nợ giùm: chỉ mặt ai?')
  await expect(panel.getByRole('button')).toHaveCount(2)
  await expect(b.getByText('Kinh đang tính chỉ mặt ai')).toBeVisible()
  await a.getByTestId('point-Song').click()

  await expect(panel).toHaveCount(0)
  await expect(a.locator('.mine .cash')).toContainText('1.150')
  await expect(c.locator('.mine .cash')).toContainText('850')
  await expect(c.getByTestId('told')).toContainText('Kinh chỉ mặt bạn')
  await expect(b.getByTestId('told')).toContainText('Kinh chỉ mặt Song')
  await expect(a.getByTestId('end-turn')).toBeVisible()
})

test('CN-36/AC-12: chưa tới lượt cũng lì xì được, người nhận thấy ai cho kèm câu nhắn', async ({ browser }) => {
  const { a, b } = await openGame(browser, { players: { Kinh: { credits: 100 }, Muc: { credits: 120 } } })
  await b.getByTestId('tab-say').click()
  await b.getByTestId('open-gift').click()
  await expect(b.getByTestId('gift-amount-200')).toBeDisabled()
  await b.getByTestId('gift-amount-100').click()
  await b.getByTestId('gift-line-1').click()
  await b.getByTestId('send-gift').click()
  await expect(b.getByTestId('panel-gift')).toHaveCount(0)
  await expect(b.locator('.mine .cash')).toContainText('20')
  await expect(a.locator('.mine .cash')).toContainText('200')
  await expect(a.getByTestId('told')).toContainText('Muc lì xì bạn')
  await expect(a.getByTestId('told')).toContainText('Thương tình cho bạn đó.')
  await a.getByTestId('tab-log').click()
  await expect(a.getByTestId('panel-log')).toContainText('Muc lì xì bạn')
})

test('CN-36/AC-13: hết ván thì gọi tên theo cách đối xử với nhau', async ({ browser }) => {
  const { a, b } = await openGame(browser, { players: { Kinh: { credits: 1000, rentIn: 5000, lent: 400 }, Muc: { rentOut: 5000, borrowed: 700 } } })
  await b.getByTestId('tab-menu').click()
  await b.getByTestId('surrender').click()
  await b.getByTestId('surrender-confirm').click()
  const rows = a.getByTestId('end-row')
  await expect(rows.nth(0)).toContainText('Chủ nợ quốc dân')
  await expect(rows.nth(0)).toContainText('cho vay 400')
  await expect(rows.nth(1)).toContainText('Chúa chổm')
})
