import { expect, type Page } from '@playwright/test'
import { arrivalMs, cues } from '../src/board/motion'
import type { GameSnapshot } from '@benden/protocol'
import { PHONE, openGame, openTwoPlayers, stage, test } from './helpers'

const lots = { 1: 'Muc', 6: 'Kinh' }
/** Nút đang thấy mà bề nào cũng dưới 44 điểm thì ngón tay khó trúng. */
const smallButtons = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .map((b) => ({ b, r: b.getBoundingClientRect() }))
      .filter(({ b, r }) => r.width > 2 && r.top < innerHeight && r.bottom > 0 && !b.closest('.sr') && Math.min(r.width, r.height) < 43.5)
      .map(({ b, r }) => `${b.getAttribute('aria-label') ?? b.textContent} ${Math.round(r.width)}x${Math.round(r.height)}`),
  )

test('CN-28/AC-07: tới lượt mình thì hiện chữ, tên tab đổi; hết lượt thì thôi', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'end' })
  await expect(b).toHaveTitle('Cháy Túi')
  await a.getByTestId('end-turn').click()
  await expect(b.getByTestId('your-turn')).toBeVisible()
  await expect(b).toHaveTitle('● Tới lượt bạn | Cháy Túi')
  await expect(b.getByTestId('your-turn')).toBeHidden()
  await expect(a).toHaveTitle('Cháy Túi')
})

test('CN-28/AC-08: đồng hồ chỉ hiện khi còn 20 giây, người ngủ quên có ghi rõ', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnMs: 45_000, turnDeadline: Date.now() + 45_000 })
  await expect(a.getByTestId('turn-clock')).toHaveCount(0)
  await stage(a, { turnMs: 12_000, turnDeadline: Date.now() + 12_001, players: { Kinh: { idle: true } } })
  await expect(a.getByTestId('turn-clock')).toHaveText(/^Bạn còn \d+ giây$/)
  await expect(b.getByTestId('turn-clock')).toHaveText(/^Kinh còn \d+ giây$/)
  await expect(a.getByTestId('slept')).toBeVisible()
  await expect(b.getByTestId('player').filter({ hasText: 'Kinh' })).toContainText('ngủ quên')
})

test('CN-28/AC-09: người khác tung thì xóc nhanh hơn 1,6 giây, tiếng khớp theo', () => {
  const move = { player: 'a', from: 0, walk: [1, 2, 3], jump: null }
  expect(arrivalMs({ dice: [1, 2], move }, false)).toBe(4380)
  expect(arrivalMs({ dice: [1, 2], move, skip: 1600 }, false)).toBe(2780)
  const s = { log: [], players: {}, phase: 'playing' } as unknown as GameSnapshot
  const list = cues(s, s, { dice: [1, 2], move, skip: 1600 }, false)
  expect([list[0], list.at(-1)]).toEqual([{ sound: 'roll', at: 0, ms: 1400 }, { sound: 'step', at: 2780 }])
})

test('CN-28/AC-10: hết việc thì lượt tự kết thúc; đang mở bảng thì chờ', async ({ browser }) => {
  const { a } = await openGame(browser, { turnStep: 'end' })
  await a.getByTestId('tab-menu').click()
  await a.getByTestId('auto-end').click()
  await a.waitForTimeout(6000)
  await expect(a.getByTestId('end-turn')).toBeVisible()
  await a.getByTestId('close-panel').click()
  await expect(a.getByTestId('roll')).toHaveText('Chờ Muc', { timeout: 9000 })
})

test('CN-28/AC-11: giao dịch xong và có người cháy túi thì cả bàn thấy thẻ báo', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], PHONE)
  // Người thứ ba: còn hai người thì bỏ cuộc là hết ván, sang màn kết thúc (AC-22).
  const c = await (await browser.newContext(PHONE)).newPage()
  await c.goto(`${await a.getByTestId('invite-link').textContent()}&name=Song`)
  await expect(a.getByTestId('player')).toHaveCount(3)
  await stage(a, { phase: 'playing', order: ['Kinh', 'Muc', 'Song'], turn: 'Kinh', turnStep: 'roll', round: 1, owners: lots, trade: { id: 't1', from: 'Kinh', to: 'Muc', getCredits: 50, deadline: Date.now() + 30_000 } })
  await b.getByTestId('decline-trade').click()
  await expect(a.getByTestId('told')).toContainText('Muc từ chối đổi với bạn')
  await stage(a, { trade: { id: 't2', from: 'Kinh', to: 'Muc', getCredits: 50, deadline: Date.now() + 30_000 } })
  await b.getByTestId('accept-trade').click()
  await expect(a.getByTestId('told')).toContainText('Bạn và Muc đã đổi xong')
  await expect(b.getByTestId('told')).toContainText('lấy 50')
  // Máy tụt lại vài bước thì nhảy tới trạng thái mới nhất, không diễn lại (CN-17/AC-09): chờ máy thứ ba theo kịp.
  await expect(c.getByTestId('last-trade')).toContainText('đồng ý')
  await b.getByTestId('tab-menu').click()
  await b.getByTestId('surrender').click()
  await b.getByTestId('surrender-confirm').click()
  for (const p of [a, c]) await expect(p.getByTestId('told')).toContainText('Muc bỏ cuộc')
})

test('CN-28/AC-12, CN-28/AC-13: trong ván mở được Luật chơi, về màn đầu vẫn giữ ghế', async ({ browser }) => {
  // Chơi tiếp tìm ván theo tên: tên riêng để không vào nhầm ván của bài khác đang chạy cùng lúc.
  const { a, b } = await openTwoPlayers(browser, ['Quay', 'Muc'], PHONE)
  await stage(a, { phase: 'playing', order: ['Quay', 'Muc'], turn: 'Quay', turnStep: 'roll', round: 1 })
  await a.getByTestId('tab-menu').click()
  await a.getByTestId('rules').click()
  await expect(a.getByTestId('rules-dialog')).toBeVisible()
  await a.getByTestId('rules-close').click()
  await a.getByTestId('go-home').click()
  await expect(a.getByTestId('home')).toBeVisible()
  await expect(b.getByTestId('player').filter({ hasText: 'Quay' })).toContainText('mất kết nối')
  await a.getByTestId('continue').click()
  await expect(a.getByTestId('phase')).toHaveText('Đang chơi')
})

test('CN-28/AC-14: chọn người đi trước vẫn thấy tên, kèm kết quả tung', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Nguyen'], PHONE)
  await b.getByTestId('ready').click()
  await a.getByTestId('start-game').click()
  const rival = a.getByTestId('players').getByTestId('player')
  await expect(rival.locator('.name')).toHaveText('Nguyen')
  await expect(rival.locator('.rolled')).toHaveText('chưa tung')
  expect(await rival.locator('.name').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true)
})

test('CN-28/AC-15: điện thoại xoay ngang thì nút nào cũng từ 44 điểm', async ({ browser }) => {
  const flat = { ...PHONE, viewport: { width: 844, height: 390 } }
  const { a } = await openGame(browser, { turnStep: 'end', owners: lots, levels: { 6: 2 } }, flat)
  expect(await smallButtons(a)).toEqual([])
  for (const id of ['land', 'say', 'menu']) {
    await a.getByTestId(`tab-${id}`).click()
    await expect(a.getByTestId(`panel-${id}`)).toBeVisible()
    expect(await smallButtons(a), id).toEqual([])
    await a.getByTestId('close-panel').click()
  }
  await stage(a, { turnStep: 'buy', players: { Kinh: { position: 19 } } })
  await expect(a.getByTestId('buy')).toBeVisible()
  expect(await smallButtons(a)).toEqual([])
})

test('CN-28/AC-16: bấm một câu trêu thì cả bàn thấy cạnh người nói, rồi tan', async ({ browser }) => {
  const { a, b } = await openGame(browser, {})
  await b.getByTestId('tab-say').click()
  await b.getByTestId('say-0').click()
  for (const p of [a, b]) await expect(p.getByTestId('player').filter({ hasText: 'Muc' }).getByTestId('said')).toHaveText('Trả tiền đi bạn ơi!')
  await expect(a.getByTestId('said')).toHaveCount(0, { timeout: 6000 })
})

test('CN-28/AC-17: ván đầu có mẹo đúng việc, bấm Đã hiểu thì không hiện lại', async ({ browser }) => {
  const fresh = { ...PHONE, storageState: { cookies: [], origins: [] } }
  const { a } = await openGame(browser, {}, fresh)
  const tip = a.getByTestId('tip')
  await expect(tip).toContainText('Bấm nút vàng để xóc')
  await tip.getByRole('button').click()
  await expect(tip).toHaveCount(0)
  await stage(a, { turnStep: 'buy', players: { Kinh: { position: 19 } } })
  await expect(tip).toContainText('Mua rồi thì ai ghé')
  await stage(a, { turnStep: 'roll' })
  await expect(tip).toHaveCount(0)
})

test('CN-28/AC-22: hết ván hiện thứ hạng, tài sản, danh hiệu; khoe được ảnh, chơi được ván mới', async ({ browser }) => {
  const { a, b } = await openGame(browser, { owners: { 6: 'Kinh', 8: 'Kinh', 1: 'Muc' }, levels: { 6: 5 }, round: 41, players: { Kinh: { credits: 1000, rentIn: 6310 }, Muc: { rentOut: 5180 } } })
  await b.getByTestId('tab-menu').click()
  await b.getByTestId('surrender').click()
  await b.getByTestId('surrender-confirm').click()
  await expect(a.getByTestId('winner')).toHaveText('Bạn thắng!')
  await expect(b.getByTestId('winner')).toHaveText('Kinh thắng!')
  const rows = a.getByTestId('end-row')
  // Ô 06 và 08 giá 100, xây 5 cấp mỗi cấp 50.
  await expect(rows.nth(0)).toContainText('Bạn')
  await expect(rows.nth(0)).toContainText('Trùm đòi nợ')
  await expect(rows.nth(0)).toContainText('1.450')
  await expect(rows.nth(0)).toContainText('2 đất, 1 khách sạn')
  await expect(rows.nth(1)).toContainText('Cây ATM của cả bàn')
  await expect(rows.nth(1)).toContainText('Bỏ cuộc')
  await expect(rows.nth(1)).toContainText('vòng 41')
  await a.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }))
  const [file] = await Promise.all([a.waitForEvent('download'), a.getByTestId('share-end').click()])
  expect(file.suggestedFilename()).toBe('chay-tui.png')
  await a.getByTestId('new-game').click()
  await expect(b.getByTestId('phase')).toHaveText('Phòng chờ')
})
