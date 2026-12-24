import { expect, test as base, type Browser, type BrowserContextOptions, type Locator, type Page } from '@playwright/test'

/** Như `test` của Playwright, thêm việc đóng mọi trang đã mở sau mỗi bài: để lại thì bàn 3D của các bài trước dồn hết bộ nhớ máy. */
export const test = base.extend<{ closePages: void }>({
  closePages: [
    async ({ browser }, use) => {
      await use()
      await Promise.all(browser.contexts().map((c) => c.close()))
    },
    { auto: true },
  ],
})

/** Bấm nút nếu đang có và đang bật; nút biến mất giữa chừng (state vừa đổi) thì bỏ qua. */
export async function clickIfEnabled(button: Locator) {
  if ((await button.count()) === 0) return
  // Nút có thể biến mất ngay sau count(): không có thời hạn thì isEnabled chờ tới hết giờ của test.
  if (!(await button.isEnabled({ timeout: 1_000 }).catch(() => false))) return
  await button.click({ timeout: 1_000 }).catch(() => {})
}

/** Tạo phòng mới ở chế độ thử (tài khoản theo `?name=`); trả link mời. */
export async function createRoom(page: Page, name: string): Promise<string> {
  await page.goto(`/?name=${name}`)
  await page.getByTestId('create-room').click()
  await expect(page.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(page.getByTestId('invite-link')).toContainText('/?room=')
  return (await page.getByTestId('invite-link').textContent())!
}

/** Hai trang (mặc định Kinh và Muc) cùng phòng (Muc vào bằng link mời), đã kết nối, thấy đủ 2 người. */
export async function openTwoPlayers(
  browser: Browser,
  names: [string, string] = ['Kinh', 'Muc'],
  options: BrowserContextOptions = {},
): Promise<{ a: Page; b: Page }> {
  const a = await (await browser.newContext(options)).newPage()
  const b = await (await browser.newContext(options)).newPage()
  const invite = await createRoom(a, names[0])
  await b.goto(`${invite}&name=${names[1]}`)
  await expect(b.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(a.getByTestId('player')).toHaveCount(2)
  await expect(b.getByTestId('player')).toHaveCount(2)
  return { a, b }
}

/** Mã phòng trong link mời của trang. */
async function roomOf(page: Page) {
  return new URL((await page.getByTestId('invite-link').first().textContent())!).searchParams.get('room')
}

/** Ghi thẳng vào state của ván trên máy chủ thử (apps/server/src/e2e.ts); người chơi ghi bằng tên. */
export async function stage(page: Page, state: Record<string, unknown>) {
  const response = await fetch('http://127.0.0.1:2568', { method: 'POST', body: JSON.stringify({ room: await roomOf(page), ...state }) })
  expect(response.ok, 'máy chủ thử không nhận tình huống').toBe(true)
}

export const PHONE: BrowserContextOptions = { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }

/** Hai người đang chơi, tới lượt Kinh, vòng 1; `state` là tình huống riêng của bài. */
export async function openGame(browser: Browser, state: Record<string, unknown>, options: BrowserContextOptions = PHONE) {
  const { a, b } = await openTwoPlayers(browser, ['Kinh', 'Muc'], options)
  const start = { phase: 'playing', order: ['Kinh', 'Muc'], turn: 'Kinh', turnStep: 'roll', round: 1 }
  await stage(a, { ...start, ...state })
  for (const p of [a, b]) await expect(p.getByTestId('phase')).toHaveText('Đang chơi')
  return { a, b }
}

/** Từ phòng chờ: cả hai Sẵn sàng (CN-20), sang bước tung chọn người đi trước. */
export async function readyBoth(a: Page, b: Page) {
  await a.getByTestId('ready').click()
  await b.getByTestId('ready').click()
  await expect(a.getByTestId('phase')).toHaveText('Đang chọn người đi trước')
}

/** Từ phòng chờ vào thẳng ván: Sẵn sàng rồi tung chọn thứ tự; trả trang đang tới lượt. */
export async function chooseOrder(a: Page, b: Page): Promise<{ mover: Page; other: Page }> {
  await readyBoth(a, b)
  return rollOrder(a, b)
}

/** Tung chọn người đi trước tới khi vào ván (hoà thì tung lại); trả trang đang tới lượt. */
export async function rollOrder(a: Page, b: Page): Promise<{ mover: Page; other: Page }> {
  await expect
    .poll(
      async () => {
        await clickIfEnabled(a.getByTestId('order-roll'))
        await clickIfEnabled(b.getByTestId('order-roll'))
        return a.getByTestId('phase').textContent()
      },
      { timeout: 45_000, intervals: [300] },
    )
    .toBe('Đang chơi')
  await expect(b.getByTestId('phase')).toHaveText('Đang chơi')

  const labels = async () => [await a.getByTestId('roll').textContent(), await b.getByTestId('roll').textContent()]
  await expect.poll(async () => (await labels()).sort().join()).toMatch(/^Chờ .+,Tung xúc xắc$/)
  const aMoves = (await labels())[0] === 'Tung xúc xắc'
  return aMoves ? { mover: a, other: b } : { mover: b, other: a }
}
