import { expect, type Page } from '@playwright/test'
import { createRoom, readyBoth, rollOrder, test } from './helpers'

/** Mọi địa chỉ trang đã gọi mà thuộc bộ hình mới. */
function watchNewLook(page: Page) {
  const seen: string[] = []
  page.on('request', (r) => {
    if (/board-v2|assets\/v2\/|\/dat-[\w-]+\.bin/.test(r.url())) seen.push(r.url())
  })
  return seen
}

test('CN-29/AC-01: máy đã chọn hình cũ thì là v1, không tải gói của v2', async ({ page }) => {
  await page.goto('/?v2=0')
  const seen = watchNewLook(page)
  await createRoom(page, 'Kinh')
  await expect(page.locator('[data-look="v1"] canvas')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByTestId('board-notice')).toHaveCount(0, { timeout: 30_000 })
  expect(seen).toEqual([])
})

test('CN-29/AC-02: Kính thấy v2, Mực thấy v1, cùng chơi một ván', async ({ browser }) => {
  test.setTimeout(120_000)
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()
  const seen = watchNewLook(a)
  const errors: string[] = []
  a.on('pageerror', (err) => errors.push(err.message))
  await a.goto('/?v2=1&name=Kinh')
  await a.getByTestId('create-room').click()
  const invite = (await a.getByTestId('invite-link').textContent())!
  expect(invite).not.toContain('v2')
  await b.goto('/?v2=0')
  await b.goto(`${invite}&name=Muc`)
  await expect(a.getByTestId('player')).toHaveCount(2)
  await expect(a.locator('[data-look="v2"] canvas')).toBeVisible({ timeout: 40_000 })
  await expect(b.locator('[data-look="v1"] canvas')).toBeVisible({ timeout: 40_000 })
  expect(seen.length).toBeGreaterThan(0)
  await readyBoth(a, b)
  const { mover } = await rollOrder(a, b)
  await mover.getByTestId('roll').click()
  await expect(a.getByTestId('phase')).toHaveText('Đang chơi')
  await expect(a.getByTestId('board-notice')).toHaveCount(0, { timeout: 30_000 })
  // Chạm ô 39 (sát ô Lãnh Lương, cạnh phải của bàn) rồi xem thẻ của nó.
  await openTile39(a)
  expect(errors).toEqual([])
})

test('CN-33/AC-02, CN-33/AC-07: máy mới vào thấy hình mới, đồ họa cao; đổi cả hai giữa ván, tải lại vẫn nhớ', async ({ browser, baseURL }) => {
  test.setTimeout(120_000)
  const fresh = { storageState: { cookies: [], origins: [{ origin: baseURL!, localStorage: [{ name: 'benden.autoEnd', value: '0' }, { name: 'benden.tips', value: 'all' }] }] } }
  const a = await (await browser.newContext(fresh)).newPage()
  const b = await (await browser.newContext()).newPage()
  const errors: string[] = []
  a.on('pageerror', (err) => errors.push(err.message))
  const invite = await createRoom(a, 'Kinh')
  await b.goto(`${invite}&name=Muc`)
  await expect(a.locator('[data-look="v2"] canvas')).toBeVisible({ timeout: 40_000 })
  await readyBoth(a, b)
  await rollOrder(a, b)
  await a.getByTestId('tab-menu').click()
  await expect(a.getByTestId('graphics')).toHaveText(/Cao/)
  await a.getByTestId('graphics').click()
  await expect(a.getByTestId('graphics')).toHaveText(/Vừa/)
  await expect(a.getByTestId('look')).toHaveText(/Hình mới/)
  await a.getByTestId('look').click()
  await expect(a.locator('[data-look="v1"] canvas')).toBeVisible({ timeout: 40_000 })
  await expect(a.getByTestId('look')).toHaveText(/Hình cũ/)
  await expect(a.getByTestId('phase')).toHaveText('Đang chơi')
  await a.reload()
  await expect(a.locator('[data-look="v1"] canvas')).toBeVisible({ timeout: 40_000 })
  await expect(a.getByTestId('phase')).toHaveText('Đang chơi')
  await a.getByTestId('tab-menu').click()
  await expect(a.getByTestId('graphics')).toHaveText(/Vừa/)
  expect(errors).toEqual([])
})

async function openTile39(page: Page) {
  const box = (await page.locator('[data-look="v2"] canvas').boundingBox())!
  // Chiếu trực giao của góc nhìn mở ván (board/View.tsx): tâm ô 39 ở (5,25; 4).
  await expect
    .poll(
      async () => {
        const at = spot(box.width, box.height)
        await page.mouse.click(box.x + at.x, box.y + at.y)
        return page.getByTestId('tile-info').count()
      },
      { timeout: 30_000, intervals: [1500] },
    )
    .toBeGreaterThan(0)
  await expect(page.getByTestId('tile-info')).toContainText('Lâu Đài Tỷ Phú Hụt')
}

function spot(width: number, height: number) {
  const zoom = Math.min(width / 24, height / 15)
  const eye = [14, 22, 22]
  const long = Math.hypot(...eye)
  const [bx, by, bz] = eye.map((v) => v / long) as [number, number, number]
  const flat = Math.hypot(bx, bz)
  const [px, pz] = [5.6, 4]
  const right = (px * bz - pz * bx) / flat
  const up = -(by * (px * bx + pz * bz)) / flat
  return { x: width / 2 + right * zoom - width * 0.132, y: height / 2 - up * zoom + height * 0.011 }
}
