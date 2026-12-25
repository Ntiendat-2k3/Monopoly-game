import { expect, type Page } from '@playwright/test'
import { chooseOrder, createRoom, openTwoPlayers, test } from './helpers'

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
  // Lần tung chọn thứ tự cũng hiện ở dòng này: xem quân đã rời ô 00, hoặc vào ô 10 thì cũng khác 00.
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

  // Không trả: bấm Vào game được ngay lúc đó, rồi có khung vẽ mới.
  await lose(a)
  await expect(notice(a)).toHaveText('Đang dựng lại bàn…')
  await b.getByTestId('ready').click()
  await a.getByTestId('start-game').click()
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
    /^Công trình trên bàn: 22$/m,
  ])
    expect(text).toMatch(line)

  await page.getByTestId('copy-measure').click()
  await expect(page.getByTestId('copy-measure')).toHaveText('Đã chép')
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, '')).toBe(text)
})

test('CN-17/AC-13: màn đầu dùng được khi phần trong phòng chưa tải; tải ngầm sau', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  const asked: string[] = []
  await page.route(/\/src\/(Game|board\/Scene)\.tsx/, async (route) => {
    asked.push(new URL(route.request().url()).pathname)
    await held
    await route.continue().catch(() => {})
  })
  await page.goto('/?name=Kinh')
  await expect(page.getByTestId('create-room')).toBeEnabled()
  // Tải ngầm: chưa bấm gì mà gói trong phòng đã được xin.
  await expect.poll(() => asked).toContain('/src/Game.tsx')
  await page.getByTestId('create-room').click()
  await expect(page.locator('.splash')).toBeVisible()
  release()
  await expect(page.getByTestId('status')).toHaveText('Đã kết nối', { timeout: 20_000 })
})

test('CN-17/AC-14: bấm tung thì nút đổi ngay, không chờ máy chủ; chỉ một lệnh được gửi', async ({ browser }) => {
  let holding = false
  const waiting: (() => void)[] = []
  const contexts = await Promise.all([browser.newContext({ reducedMotion: 'reduce' }), browser.newContext({ reducedMotion: 'reduce' })])
  const [a, b] = await Promise.all(contexts.map((c) => c.newPage()))
  for (const page of [a!, b!])
    await page.routeWebSocket(/:2\d{3}\b/, (ws) => {
      const server = ws.connectToServer()
      server.onMessage((m) => (holding ? waiting.push(() => ws.send(m)) : ws.send(m)))
    })
  const invite = await createRoom(a!, 'Kinh')
  await b!.goto(`${invite}&name=Muc`)
  await expect(a!.getByTestId('player')).toHaveCount(2)
  const { mover } = await chooseOrder(a!, b!)
  const roll = mover.getByTestId('roll')
  holding = true
  await roll.click()
  await expect(roll).toHaveText('Đang xóc')
  await expect(roll).toBeDisabled()
  // Máy chủ trả lời: hết chờ, quân rời ô 00, không có lệnh trùng nào bị từ chối.
  holding = false
  waiting.forEach((send) => send())
  await expect(mover.getByText('Đang xóc')).toHaveCount(0)
  await expect(mover.getByTestId('position').filter({ hasNotText: 'ô 00' })).toHaveCount(1)
  await expect(mover.getByTestId('command-error')).toHaveCount(0)
})

test('CN-17/AC-16: vừa chờ máy chủ vừa chờ bàn 3D thì chỉ có một vòng xoay', async ({ page }) => {
  await page.route(/\/board\/Scene\.tsx/, () => {})
  await page.routeWebSocket(/:2\d{3}\b/, () => {})
  await page.goto('/?name=Kinh')
  await page.getByTestId('create-room').click()
  await expect(page.locator('.app .spinner').filter({ visible: true })).toHaveCount(1)
  await expect(page.getByTestId('board-notice')).toBeHidden()
})

/** Hình cũ: nhà con 8 khu, mỗi khu một lệnh, mỗi khách sạn một lệnh; bàn, đảo, thị trấn, chữ, quân thêm chừng 25. Hình mới nhiều chất liệu hơn. */
const DRAWS = [
  { title: 'CN-17/AC-17: bàn đủ nhà vẫn vẽ ít lệnh, đứng yên thì không vẽ', v2: 0, most: 60 },
  { title: 'CN-33/AC-06: hình mới, bàn đủ nhà vẽ dưới 130 lệnh, đứng yên thì không vẽ', v2: 1, most: 130 },
]
for (const { title, v2, most } of DRAWS) {
  test(title, async ({ browser }) => {
    const page = await (await browser.newContext()).newPage()
    // Đếm lệnh vẽ của từng khung ngay ở WebGL.
    await page.addInitScript(() => {
      const frames: number[] = []
      Object.assign(window, { frames })
      let calls = 0
      const proto = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: unknown[]) => unknown>
      for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
        const draw = proto[name]!
        proto[name] = function (this: unknown, ...args: unknown[]) {
          if (calls++ === 0) {
            queueMicrotask(() => {
              frames.push(calls)
              calls = 0
            })
          }
          return draw.apply(this, args)
        }
      }
    })
    const frames = () => page.evaluate(() => (window as unknown as { frames: number[] }).frames)
    // `?do=1`: bàn trống được thay bằng bàn đủ nhà ở cả 22 ô đất.
    await page.goto(`/?do=1&name=Kinh&v2=${v2}`)
    await page.getByTestId('create-room').click()
    await expect(page.getByTestId('invite-link').first()).toBeAttached()
    await expect(notice(page)).toHaveCount(0, { timeout: 20_000 })
    // Nhà cửa của hình mới tới sau mặt đất: tải xong hết mới đếm.
    await page.waitForLoadState('networkidle')
    await expect
      .poll(async () => {
        const before = (await frames()).length
        await page.waitForTimeout(700)
        const now = await frames()
        return now.length === before && now.at(-1)! > 20
      }, { timeout: 20_000 })
      .toBe(true)
    const last = (await frames()).at(-1)!
    test.info().annotations.push({ type: 'số lệnh vẽ', description: String(last) })
    expect(last).toBeLessThan(most)
  })
}
