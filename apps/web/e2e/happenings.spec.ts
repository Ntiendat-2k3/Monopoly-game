import { expect, type Page } from '@playwright/test'
import { openGame, stage, test } from './helpers'

const purse = async (p: Page) => (await p.locator('.mine .cash').textContent())!.split('·')[1]!.replace(/\D/g, '')

test('CN-38/AC-22: rồng đòi cống, hai người cùng chọn rồi mới lật; góp thiếu thì người góp ít nhất bị quắp', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turn: 'Muc', turnStep: 'end', round: 5, players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } } })
  await b.getByTestId('end-turn').click()
  for (const p of [a, b]) await expect(p.getByTestId('tribute-panel')).toContainText('Rồng đòi 80 CR')
  await expect(a.getByTestId('roll')).toBeDisabled()
  await a.getByTestId('offer-0').click()
  await expect(b.getByTestId('payer-Kinh')).toContainText('Đã góp')
  await expect(b.getByTestId('payer-Muc')).toContainText('Đang tính')
  await expect(a.getByTestId('offer-0')).toHaveCount(0)
  await b.getByTestId('offer-40').click()
  await expect(a.getByTestId('tribute-reveal')).toContainText(/Thiếu 40\sCR, rồng quắp bạn!/)
  await expect(b.getByTestId('tribute-reveal')).toContainText(/Thiếu 40\sCR, rồng quắp Kinh!/)
  await expect(b.getByTestId('tribute-reveal')).toContainText(/Góp 0\sCR/)
  expect([await purse(a), await purse(b)]).toEqual(['920', '960'])
  await expect(a.getByTestId('roll')).toBeEnabled()
})

test('CN-38/AC-23: đi ngang ô có vali thì nhặt được, cả bàn thấy trong đó có gì', async ({ browser }) => {
  // Tung ít nhất 2 điểm nên chắc chắn đi tới hay đi ngang ô 12.
  const { a, b } = await openGame(browser, { drift: 12, players: { Kinh: { credits: 1000, position: 10 }, Muc: { credits: 1000 } }, owners: {} })
  await a.getByTestId('roll').click()
  await expect(a.getByTestId('told')).toContainText(/Bạn (nhặt được|mở trúng)/)
  await expect(b.getByTestId('told')).toContainText(/Kinh (nhặt được|mở trúng)/)
  // Món nào thì máy chủ bốc: thẻ thì tiền đứng yên, ổ kiến mất 20, còn lại là được tiền.
  const told = (await a.getByTestId('told').textContent())!
  const got = Number(await purse(a)) - 1000
  if (told.includes('thẻ thông hành')) expect(got).toBe(0)
  else if (told.includes('ổ kiến lửa')) expect(got).toBe(-20)
  else expect(got).toBeGreaterThan(0)
})

test('CN-38/AC-24: có tin bão trước một vòng, vòng sau bão giật mất một cấp của hai nhà cao nhất', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turn: 'Muc', turnStep: 'end', round: 12, owners: { 1: 'Kinh', 3: 'Kinh', 6: 'Muc' }, levels: { 1: 1, 3: 3, 6: 5 }, players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } } })
  await b.getByTestId('end-turn').click()
  for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText('Bão sắp vào Xóm Cuối Tháng và Phố Ăn Vặt')
  await stage(a, { turn: 'Muc', turnStep: 'end' })
  await b.getByTestId('end-turn').click()
  await expect(a.getByTestId('told')).toContainText('Bão giật bay nhà!', { timeout: 12_000 })
  await expect(a.getByTestId('told')).toContainText('Ngõ Trà Đá của Muc, Hẻm Hết Tiền của bạn')
})
