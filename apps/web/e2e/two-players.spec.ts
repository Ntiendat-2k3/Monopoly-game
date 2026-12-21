import { expect, test } from '@playwright/test'

test('hai người cùng phòng: thấy nhau, tung theo lượt, đồng bộ vị trí', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  const b = await (await browser.newContext()).newPage()

  await a.goto('/?name=Kinh')
  await expect(a.getByTestId('status')).toHaveText('Đã kết nối')
  await b.goto('/?name=Muc')
  await expect(b.getByTestId('status')).toHaveText('Đã kết nối')

  // cả hai thấy đủ 2 người
  await expect(a.getByTestId('player')).toHaveCount(2)
  await expect(b.getByTestId('player')).toHaveCount(2)

  // người vào trước đi trước; người kia không bấm được
  await expect(a.getByTestId('roll')).toBeEnabled()
  await expect(b.getByTestId('roll')).toBeDisabled()

  await a.getByTestId('roll').click()
  await expect(a.getByTestId('last-roll')).toContainText('Lần tung gần nhất')

  // b thấy cùng kết quả và vị trí, và tới lượt b
  const rollA = await a.getByTestId('last-roll').textContent()
  await expect(b.getByTestId('last-roll')).toHaveText(rollA!)
  const posA = await a.getByTestId('position').allTextContents()
  await expect(b.getByTestId('position')).toHaveText(posA)
  await expect(b.getByTestId('roll')).toBeEnabled()
  await expect(a.getByTestId('roll')).toBeDisabled()
})

test('tải lại trang giữ ghế cũ', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage()
  await page.goto('/?name=Song')
  await expect(page.getByTestId('status')).toHaveText('Đã kết nối')
  const before = await page.getByTestId('player').count()
  await page.reload()
  await expect(page.getByTestId('status')).toHaveText('Đã kết nối')
  await expect(page.getByText('Song (bạn)')).toBeVisible()
  await expect(page.getByTestId('player')).toHaveCount(before)
})

test.fixme('CN-02/AC-07: tung rồi Kết thúc lượt, lượt sang người kia, hai bên thấy cùng kết quả', async () => {})
