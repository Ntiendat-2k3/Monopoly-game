import { expect, test } from '@playwright/test'
import { chooseOrder, createRoom, openTwoPlayers } from './helpers'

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
  const { a, b } = await openTwoPlayers(browser)
  await chooseOrder(a, b)
  const rows = async (page: typeof a) =>
    (await page.getByTestId('player').allTextContents()).map((t) => t.replace(' (bạn)', ''))
  const before = await rows(a)

  await a.context().close()
  const again = await (await browser.newContext()).newPage()
  await again.goto('/?name=Kinh')
  const cont = again.getByTestId('continue')
  await expect(cont).toHaveText('Chơi tiếp')
  const y = async (testId: string) => (await again.getByTestId(testId).boundingBox())!.y
  expect(await y('continue')).toBeLessThan(await y('create-room'))

  await cont.click()
  await expect(again.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(again.getByText('Kinh (bạn)')).toBeVisible()
  await expect(again.getByTestId('player')).toHaveCount(2)
  expect(await rows(again)).toEqual(before)
})
