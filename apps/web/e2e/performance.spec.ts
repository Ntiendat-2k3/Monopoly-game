import { expect, test, type Page } from '@playwright/test'
import { chooseOrder, createRoom, openTwoPlayers } from './helpers'

const notice = (page: Page) => page.getByTestId('board-notice')

test('CN-17/AC-01: phần 3D chưa tải xong vẫn vào ván và tung được', async ({ browser }) => {
  const release: (() => void)[] = []
  const contexts = await Promise.all([browser.newContext(), browser.newContext()])
  for (const context of contexts) {
    const held = new Promise<void>((resolve) => release.push(resolve))
    await context.route(/\/board\/Scene\.tsx|\.glb/, async (route) => {
      await held
      await route.continue().catch(() => {})
    })
  }
  const [a, b] = await Promise.all(contexts.map((c) => c.newPage()))
  const invite = await createRoom(a!, 'Kinh')
  await b!.goto(`${invite}&name=Muc`)
  await expect(a!.getByTestId('player')).toHaveCount(2)
  await expect(notice(a!)).toHaveText('Đang tải bàn…')

  const { mover, other } = await chooseOrder(a!, b!)
  // Lần tung chọn thứ tự cũng hiện ở dòng này: xem quân đã rời ô 00, hoặc vào ô 09 thì cũng khác 00.
  await mover.getByTestId('roll').click()
  await expect(other.getByTestId('position').filter({ hasNotText: 'ô 00' })).toHaveCount(1)
  await expect(notice(mover)).toHaveText('Đang tải bàn…')
  await expect(mover.locator('canvas')).toHaveCount(0)

  release.forEach((go) => go())
  for (const page of [mover, other]) {
    await expect(page.locator('canvas')).toBeVisible({ timeout: 20_000 })
    await expect(notice(page)).toHaveCount(0, { timeout: 20_000 })
  }
})

/** Lấy mất ngữ cảnh WebGL của bàn; giữ lại phần mở rộng để trả sau. */
const lose = (page: Page) =>
  page.evaluate(() => {
    const ext = document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!
    Object.assign(window, { ext })
    ext.loseContext()
  })
const contextLost = (page: Page) => page.evaluate(() => document.querySelector('canvas')!.getContext('webgl2')!.isContextLost())

test('CN-17/AC-03: mất ngữ cảnh WebGL thì bàn tự dựng lại, nút vẫn bấm được', async ({ browser }) => {
  const { a, b } = await openTwoPlayers(browser)
  await expect(notice(a)).toHaveCount(0, { timeout: 20_000 })
  await a.evaluate(() => {
    Object.assign(window, { firstCanvas: document.querySelector('canvas') })
  })
  const sameCanvas = () => a.evaluate(() => (window as unknown as { firstCanvas: Element }).firstCanvas === document.querySelector('canvas'))

  // Trình duyệt trả lại: vẽ tiếp trên khung cũ.
  await lose(a)
  await expect(notice(a)).toHaveText('Đang dựng lại bàn…')
  await a.evaluate(() => (window as unknown as { ext: WEBGL_lose_context }).ext.restoreContext())
  await expect(notice(a)).toHaveCount(0)
  expect(await contextLost(a)).toBe(false)
  expect(await sameCanvas()).toBe(true)

  // Không trả: bấm Sẵn sàng được ngay lúc đó, rồi có khung vẽ mới.
  await lose(a)
  await expect(notice(a)).toHaveText('Đang dựng lại bàn…')
  await a.getByTestId('ready').click()
  await b.getByTestId('ready').click()
  await expect(a.getByTestId('phase')).toHaveText('Đang chọn người đi trước')
  await expect(notice(a)).toHaveCount(0, { timeout: 10_000 })
  expect(await sameCanvas()).toBe(false)
  expect(await contextLost(a)).toBe(false)
})

test('CN-17/AC-04: ?do=1 đo khung hình 10 giây và chép được số đo', async ({ browser }) => {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  await page.goto('/?name=Kinh&do=1')
  await page.getByTestId('create-room').click()
  await expect(notice(page)).toHaveCount(0, { timeout: 20_000 })
  // Tạo phòng xong địa chỉ đổi sang `?room=`, vẫn còn chế độ đo khi tải lại.
  expect(new URL(page.url()).searchParams.get('do')).toBe('1')

  await page.getByTestId('measure-short').click()
  const result = page.getByTestId('measure-result')
  await expect(result).toBeVisible({ timeout: 25_000 })
  const text = (await result.textContent())!
  for (const line of [
    /^Bấm được sau: [1-9]\d* ms$/m,
    /^Tải tới lúc bấm được: \d+ KB$/m,
    /^Bàn hiện sau: [1-9]\d* ms$/m,
    /^Khung hình \(1\d giây\): \d+,\d FPS, p95 \d+,\d ms$/m,
    /^Lệnh vẽ: [1-9]\d* · tam giác: [1-9]\d*$/m,
    /^Bộ nhớ: /m,
    /^Mất ngữ cảnh WebGL: 0 lần$/m,
    /^Công trình trên bàn: 45$/m,
  ])
    expect(text).toMatch(line)

  await page.getByTestId('copy-measure').click()
  await expect(page.getByTestId('copy-measure')).toHaveText('Đã chép')
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '')).toBe(text)
})
