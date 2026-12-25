import { expect } from '@playwright/test'
import { openGame, stage, test } from './helpers'

test('CN-37/AC-07: màn Giao dịch không còn tiền mặt; thẻ thông hành có giá riêng, trả giá vẫn giữ giá đó', async ({ browser }) => {
  const { a, b } = await openGame(browser, { players: { Kinh: { credits: 1000 }, Muc: { credits: 1000, cards: ['hen-xui-6'] } } })
  await a.getByTestId('tab-trade').click()
  const trade = a.getByTestId('trade-panel')
  await expect(trade).toContainText('Chưa có gì để đổi')
  await expect(trade).not.toContainText('Tiền mặt')
  await expect(a.getByTestId('propose-trade')).toBeDisabled()
  await a.getByTestId('trade-get-card').check()
  await a.getByTestId('price-hen-xui-6').fill('80')
  await expect(trade).toContainText(/còn lại 920\sCR/)
  await a.getByTestId('propose-trade').click()

  await b.getByTestId('counter-trade').click()
  await expect(b.getByTestId('price-hen-xui-6')).toHaveValue('80')
  await b.getByTestId('price-up-hen-xui-6').click()
  await b.getByTestId('propose-trade').click()
  await a.getByTestId('accept-trade').click()
  await expect(a.locator('.mine .cash')).toContainText('910')
  await expect(b.locator('.mine .cash')).toContainText('1.090')
})

test('CN-37/AC-09: sang vòng rồng phun nước thì cả hai trang thấy thẻ báo và tiền tăng; vòng rồng đói thì thấy ai bị quắp', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turn: 'Muc', turnStep: 'end', round: 5, players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } } })
  await b.getByTestId('end-turn').click()
  for (const p of [a, b]) {
    await expect(p.getByTestId('told')).toContainText(/Rồng phun nước tặng cả bàn.*mỗi nhà 60\sCR.*\+60\sCR/)
    await expect(p.locator('.mine .cash')).toContainText('1.060')
  }
  await a.getByTestId('tab-log').click()
  await expect(a.getByTestId('log-row').first()).toContainText('Rồng phun nước, mỗi nhà một phần')
  await a.getByTestId('close-panel').click()

  await stage(a, { turn: 'Muc', turnStep: 'end', round: 9, players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } } })
  await expect(b.locator('.mine .cash')).toContainText('1.000')
  await b.getByTestId('end-turn').click()
  for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText(/Rồng quắp tiền của (bạn|Kinh|Muc)/)
  const left = await Promise.all([a, b].map(async (p) => (await p.locator('.mine .cash').textContent())!.split('·')[1]!.replace(/\D/g, '')))
  expect(left.sort()).toEqual(['1000', '900'])
})
