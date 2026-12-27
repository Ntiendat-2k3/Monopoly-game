import { expect } from '@playwright/test'
import { openGame, test } from './helpers'

const seats = (kinh: object, muc: object = {}) => ({ Kinh: { credits: 300, position: 36, ...kinh }, Muc: { credits: 1000, position: 20, ...muc } })

test('CN-35/AC-22: hỏi vay bạn, người kia ra điều kiện khác rồi chốt; hai trang cùng thấy sổ nợ', async ({ browser }) => {
  const { a, b } = await openGame(browser, { round: 4, owners: { 39: 'Kinh' }, players: seats({}) })
  await a.getByTestId('tab-loan').click()
  await a.getByTestId('lender-Muc').click()
  await a.getByTestId('loan-amount').fill('200')
  await a.getByTestId('rate-10').click()
  await a.getByTestId('term-3').click()
  await a.getByTestId('loan-tile').selectOption('39')
  await expect(a.getByTestId('loan-sum')).toHaveText(/Vòng 7 bạn trả 220\sCR\. Không trả nổi thì Lâu Đài Tỷ Phú Hụt về Muc\./)
  await a.getByTestId('send-loan').click()

  await expect(b.getByTestId('trade-offer')).toContainText(/Kinh hỏi vay bạn: 200\sCR, lãi 10%, trả sau 3 vòng\. Làm tin: Lâu Đài Tỷ Phú Hụt\./)
  await b.getByTestId('counter-trade').click()
  await b.getByTestId('rate-50').click()
  await b.getByTestId('send-loan').click()
  await expect(a.getByTestId('offer-net')).toHaveText(/Bạn sẽ trả 300\sCR/)
  await a.getByTestId('accept-trade').click()

  await expect(a.locator('.mine .cash')).toContainText('500')
  await expect(a.getByTestId('told')).toContainText('Muc cho bạn vay')
  for (const p of [a, b]) await p.getByTestId('tab-loan').click()
  await expect(a.getByTestId('loan-row')).toContainText(/Bạn nợ Muc 300\sCR/)
  await expect(b.getByTestId('loan-row')).toContainText(/Kinh nợ bạn 300\sCR/)
  await expect(b.getByTestId('loan-row')).toContainText('Trả ở vòng 7, còn 3 vòng, làm tin Lâu Đài Tỷ Phú Hụt')
})

test('CN-35/AC-23: vay ngân hàng thấy ngay mức tối đa, vay xong tiền vào ví, trả luôn được', async ({ browser }) => {
  const { a } = await openGame(browser, { owners: { 1: 'Kinh' }, players: seats({}) })
  await a.getByTestId('tab-loan').click()
  await a.getByTestId('lender-bank').click()
  await expect(a.getByTestId('loan-sum')).toHaveText(/Ngân hàng cho bạn vay tối đa 30\sCR, bằng nửa giá trị nhà đất\./)
  await expect(a.getByTestId('send-loan')).toBeDisabled()
  await a.getByTestId('loan-amount').fill('30')
  await a.getByTestId('send-loan').click()
  await expect(a.locator('.mine .cash')).toContainText('330')
  await a.getByTestId('tab-loan').click()
  await a.getByTestId('repay-loan').click()
  await expect(a.locator('.mine .cash')).toContainText('294')
  await expect(a.getByTestId('loan-row')).toHaveCount(0)
})

const BROKE = { owners: { 39: 'Muc' }, turnStep: 'debt', debt: { debtor: 'Kinh', creditor: 'Muc', amount: 400, reason: 'rent', broke: true }, lastRent: { tile: 39, payer: 'Kinh', owner: 'Muc', rent: 400, paid: 0 }, players: seats({ credits: 250, position: 39 }) }

test('CN-35/AC-24: không đủ tiền thuê thì năn nỉ, chủ nhà lấy nửa là đi tiếp', async ({ browser }) => {
  const { a, b } = await openGame(browser, BROKE)
  await expect(a.getByTestId('debt-panel')).toContainText('Bán hết cũng không đủ, phải nhờ người khác thôi.')
  await a.getByTestId('beg-rent').click()
  await expect(b.getByTestId('trade-offer')).toContainText(/Kinh năn nỉ bạn: không đủ trả 400\sCR tiền thuê\./)
  await b.getByTestId('mercy-half').click()
  await expect(a.locator('.mine .cash')).toContainText('50')
  await expect(a.getByTestId('debt-panel')).toHaveCount(0)
  await expect(a.getByTestId('end-turn')).toBeVisible()
})

test('CN-35/AC-25: chủ nhà đòi đủ thì hết năn nỉ được, bấm Chịu thua là phá sản', async ({ browser }) => {
  const { a, b } = await openGame(browser, BROKE)
  await a.getByTestId('beg-rent').click()
  await b.getByTestId('decline-trade').click()
  await expect(a.getByTestId('beg-rent')).toBeDisabled()
  await expect(a.getByTestId('beg-rent')).toHaveText('Đã năn nỉ rồi')
  await a.getByTestId('give-up').click()
  await expect(a.getByTestId('give-up')).toHaveText('Bấm lần nữa là thua')
  await a.getByTestId('give-up').click()
  await expect(a.getByTestId('phase')).toHaveText('Ván đã kết thúc')
})

const owed = (due: number) => ({ id: 'l0', lender: '', borrower: 'Kinh', amount: 240, due, tile: -1, extended: false })

test('CN-35/AC-30: còn một vòng nữa tới hạn thì nhắc số phải trả và phần còn thiếu, bấm vào mở bảng Vay nợ', async ({ browser }) => {
  const { a, b } = await openGame(browser, { round: 29, loans: [owed(30)], players: seats({ credits: 200 }) })
  await expect(a.getByTestId('due-note')).toHaveText(/^Vòng sau trả ngân hàng 240\sCR, thiếu 40\sCR$/)
  await expect(b.getByTestId('due-note')).toHaveCount(0)
  await a.getByTestId('due-note').click()
  await expect(a.getByTestId('loan-row')).toContainText('Trả ở vòng 30, còn 1 vòng')
})

test('CN-35/AC-31: tới hạn ngân hàng mà bán hết vẫn thiếu thì còn hỏi vay bạn được, đủ là chơi tiếp', async ({ browser }) => {
  const { a, b } = await openGame(browser, { round: 30, owners: { 1: 'Kinh' }, loans: [owed(30)], turnStep: 'debt', debt: { debtor: 'Kinh', creditor: '', amount: 240, reason: 'repay', loan: 'l0', broke: true }, players: seats({ credits: 100 }) })
  await expect(a.getByTestId('debt-panel')).toContainText(/Khoản vay ngân hàng tới hạn, phải trả 240\sCR mà chỉ có 100\sCR\. Bán hết cũng không đủ/)
  await expect(a.getByTestId('sell-1')).toContainText('+60')
  await expect(a.getByTestId('ask-extend')).toHaveCount(0)
  await a.getByTestId('debt-borrow').click()
  await expect(a.getByTestId('loan-amount')).toHaveValue('140')
  await a.getByTestId('send-loan').click()
  await b.getByTestId('accept-trade').click()
  await expect(a.getByTestId('debt-panel')).toHaveCount(0)
  await expect(a.getByTestId('phase')).not.toHaveText('Ván đã kết thúc')
})
