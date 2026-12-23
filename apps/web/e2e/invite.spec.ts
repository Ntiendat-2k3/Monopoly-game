import { expect } from '@playwright/test'
import { chooseOrder, createRoom, openTwoPlayers, test } from './helpers'

test('CN-11/AC-04: tạo phòng có ?room=, link mời đưa người thứ hai vào đúng phòng', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()
  const invite = await createRoom(a, 'Kinh')

  await expect(a).toHaveURL(/\?room=[^&]+/)
  const roomId = new URL(a.url()).searchParams.get('room')!
  expect(invite).toContain(`/?room=${roomId}`)

  await b.goto(`${invite}&name=Muc`)
  await expect(b.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(b).toHaveURL(new RegExp(`\\?room=${roomId}`))
  await expect(a.getByTestId('player')).toHaveCount(2)
  await expect(b.getByTestId('player')).toHaveCount(2)
  await expect(a.getByText('Kinh (bạn)')).toBeVisible()
  await expect(b.getByText('Muc (bạn)')).toBeVisible()
})

test('CN-11/AC-05: đóng trang rồi mở lại thì có nút Chơi tiếp, bấm về đúng ghế', async ({ browser }) => {
  // Tài khoản riêng: Chơi tiếp chọn ván mới nhất của tài khoản, không được lẫn ván của test khác.
  const name = `Kinh${Date.now().toString(36)}`
  const { a, b } = await openTwoPlayers(browser, [name, 'Muc'])
  await chooseOrder(a, b)
  const rows = async (page: typeof a) =>
    (await page.getByTestId('player').allTextContents()).map((t) => t.replace(' (bạn)', ''))
  const before = await rows(a)

  await a.context().close()
  const again = await (await browser.newContext()).newPage()
  await again.goto(`/?name=${name}`)
  const cont = again.getByTestId('continue')
  await expect(cont).toContainText('Chơi tiếp')
  const roomId = new URL(b.url()).searchParams.get('room')!
  const y = async (testId: string) => (await again.getByTestId(testId).boundingBox())!.y
  expect(await y('continue')).toBeLessThan(await y('create-room'))

  await cont.click()
  await expect(again.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(again).toHaveURL(new RegExp(`room=${roomId}`))
  await expect(again.getByText(`${name} (bạn)`)).toBeVisible()
  await expect(again.getByTestId('player')).toHaveCount(2)
  expect(await rows(again)).toEqual(before)
})

test('CN-11/AC-23, CN-11/AC-24: nhập mã 5 số ở màn đầu thì vào đúng phòng, sai mã thì nhập lại được', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()
  await createRoom(a, 'Kinh')
  const code = (await a.getByTestId('room-code').textContent())!
  expect(code).toMatch(/^[1-9]\d{4}$/)

  await b.goto('/?name=Muc')
  const input = b.getByTestId('room-code-input')
  const join = b.getByTestId('join-code')
  await input.fill(code.slice(0, 4))
  await expect(join).toBeDisabled()
  // Mã bắt đầu bằng 0 không bao giờ được cấp.
  await input.fill('00000')
  await join.click()
  await expect(b.getByTestId('join-error')).toHaveText('Không tìm thấy phòng')

  await input.fill(code)
  await join.click()
  await expect(b.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(b).toHaveURL(new RegExp(`\\?room=${code}`))
  await expect(a.getByTestId('player')).toHaveCount(2)
  await expect(b.getByText('Muc (bạn)')).toBeVisible()
})
