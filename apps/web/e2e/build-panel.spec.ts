import { expect, type Browser } from '@playwright/test'
import { test } from './helpers'

const player = (name: string, credits: number, extra = {}) => ({ name, character: 'lua', ready: true, position: 0, credits, connected: true, orderRoll: 8, mustReroll: false, doubles: 0, signalLost: false, signalTries: 0, cards: [], bankrupt: false, absent: false, bot: false, ...extra })

/** Ván giữa chừng của Kính (k) và Mực (m): đủ khu phụ thuộc xúc xắc nên dựng sẵn state thay cho máy chủ. */
const game = (over = {}) => ({
  protocolVersion: 16, stateVersion: 1, phase: 'playing', turn: 'k', turnStep: 'end', round: 19, order: ['k', 'm'], lastRoll: [4, 5],
  owners: { 10: 'k', 13: 'k', 14: 'm', 16: 'k', 17: 'k', 18: 'k' }, levels: {}, mortgaged: {}, bank: { houses: 32, hotels: 12 },
  auction: { id: '', tile: 0, round: 1, deadline: 0, bidders: [], submitted: [], priority: [] }, lastAuction: { tile: -1, winner: '', price: 0, bids: {} },
  lastRent: { tile: -1, payer: '', owner: '', rent: 0, paid: 0, doubled: false, level: 0, ferries: 0, late: false },
  lastSignal: { player: '', reason: 'paid', tries: 0, paid: 0, fee: 0 }, lastCard: { player: '', card: '', amount: 0, paid: 0 }, lastFee: { player: '', fee: 0, paid: 0 },
  debt: { debtor: '', creditor: '', amount: 0, reason: '' }, lastBankrupt: { player: '', creditor: '', reason: '' },
  trade: { id: '', from: '', to: '', giveTiles: [], giveCredits: 0, giveCards: [], getTiles: [], getCredits: 0, getCards: [], deadline: 0 }, lastTrade: { id: '', from: '', to: '', result: '' },
  pause: { reason: '', auctionLeft: 0, tradeLeft: 0 }, vote: { id: '', kind: '', by: '', target: '', agreed: [] }, log: [], winner: '',
  players: { k: player('Kính', 1220), m: player('Mực', 2261, { character: 'muc' }) }, ...over,
})

/** Mở bảng Xây nhà trên trang có state cho sẵn; `sent` ghi các lệnh trang gửi đi. */
async function openPanel(browser: Browser, over = {}, portrait = true) {
  const page = await (await browser.newContext({ viewport: portrait ? { width: 390, height: 844 } : { width: 1440, height: 900 } })).newPage()
  await page.route('**/src/net/useGame.ts*', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `window.sent=[];const none=()=>{};const state=${JSON.stringify({ status: 'online', snapshot: game(over), sessionId: 'k', lastResult: null, joinError: null, moved: false, pending: null, roomId: '48213' })};
for (const k of ['build','mortgage','unmortgage','sellBuilding','proposeTrade']) state[k]=(x)=>window.sent.push([k,x]);
const api=new Proxy(state,{get:(t,k)=>k in t?t[k]:none});export const useGame=()=>api`,
    }),
  )
  await page.goto('/?create=1&name=Kinh')
  if (!(await page.getByTestId('panel-build').isVisible().catch(() => false)) && !('debt' in over)) await page.getByTestId('tab-build').click()
  await expect(page.getByTestId('panel-build')).toBeVisible()
  return { page, sent: () => page.evaluate(() => (window as unknown as { sent: unknown[] }).sent) }
}

test('CN-05/AC-17: chưa đủ khu thì bảng Xây nhà chỉ ô còn thiếu, Đổi với Mực mở Giao dịch có sẵn ô đó', async ({ browser }) => {
  const { page } = await openPanel(browser)
  const lilac = page.getByTestId('district-khu-chuyen-tiep')
  await expect(lilac).toContainText('2/3 ô')
  await expect(lilac).toContainText('Mực giữ')
  await expect(page.getByTestId('district-ben-cap')).toContainText('Đi trúng Cầu Quang thì mua, giá 140 CR.')
  await expect(page.getByTestId('district-ben-cap').getByTestId('ask-trade')).toHaveCount(0)
  await expect(page.getByTestId('build')).toHaveCount(0)
  await lilac.getByTestId('ask-trade').click()
  await expect(page.getByTestId('trade-panel')).toContainText('Đổi với Mực')
  await expect(page.getByTestId('trade-get').and(page.locator('[value="14"]'))).toBeChecked()
  await expect(page.locator('.half.get .thing', { hasText: 'Trạm Sóng' })).toBeInViewport({ ratio: 0.9 })
  await expect(page.getByTestId('trade-suggestion')).toContainText('Trạm Sóng')
  // Mở lại từ nút Giao dịch thì không giữ ô đã chọn sẵn.
  await page.getByTestId('close-trade').click()
  await page.getByTestId('tab-trade').click()
  await expect(page.getByTestId('trade-get').and(page.locator('[value="14"]'))).not.toBeChecked()
})

test('CN-05/AC-18: đủ khu thì mỗi ô có nút xây kèm giá và tiền thuê; không xây được thì ghi lý do', async ({ browser }) => {
  const owners = { 14: 'k', 16: 'k', 17: 'k' }
  const { page, sent } = await openPanel(browser, { owners })
  const row = (p = page) => p.getByTestId('build-row')
  await expect(row().nth(0)).toContainText('Thuê 28 lên 70 CR')
  await row().nth(0).getByRole('button', { name: 'Xây nhà ở Trạm Sóng, 100 CR' }).click()
  expect(await sent()).toEqual([['build', 14]])

  const uneven = (await openPanel(browser, { owners, levels: { 14: 1 } })).page
  await expect(row(uneven).nth(0)).toContainText('Xây đều: xây Đài Rơ-le trước')
  await expect(row(uneven).nth(0).getByTestId('build')).toHaveCount(0)

  const hotel = (await openPanel(browser, { owners, levels: { 14: 5, 16: 4, 17: 4 } }, false)).page
  await expect(row(hotel).nth(0)).toContainText('Khách sạn, thuê 950 CR')
  await expect(row(hotel).nth(1).getByTestId('build')).toHaveText('Khách sạn 100 CR')

  const poor = (await openPanel(browser, { owners, players: { k: player('Kính', 40), m: player('Mực', 900) } })).page
  await expect(row(poor).nth(0)).toContainText('Không đủ tiền, cần 100 CR')
})

test('CN-08/AC-30: thế chấp nằm trong "Cần tiền gấp?" đóng sẵn, tự mở khi đang nợ', async ({ browser }) => {
  const { page, sent } = await openPanel(browser)
  await expect(page.getByTestId('mortgage').first()).toBeHidden()
  await page.getByTestId('need-cash').click()
  await expect(page.getByTestId('asset-list')).toContainText('không thu được tiền thuê')
  const depot = page.getByTestId('asset-row').first()
  await expect(depot).toContainText('Chuộc lại 77 CR')
  await expect(depot.getByTestId('mortgage')).toBeInViewport()
  await depot.getByRole('button', { name: 'Nhận 70 CR' }).click()
  expect(await sent()).toEqual([['mortgage', 10]])

  const debt = (await openPanel(browser, { turnStep: 'debt', debt: { debtor: 'k', creditor: 'm', amount: 1400, reason: 'rent' }, mortgaged: { 10: true } })).page
  await expect(debt.getByTestId('need-cash')).toHaveText('Kiếm tiền trả nợ')
  await expect(debt.getByTestId('mortgage').first()).toBeInViewport()
  await expect(debt.getByTestId('asset-row').first()).toContainText('trả nợ xong mới chuộc được')
  await expect(debt.getByTestId('build-list')).toHaveCount(0)
})
