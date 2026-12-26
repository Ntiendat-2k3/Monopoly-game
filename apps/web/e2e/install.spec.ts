import { expect } from '@playwright/test'
import { PHONE, test } from './helpers'

test('CN-25/AC-29: trình duyệt mời cài thì màn đầu có nút Cài game, bấm là hỏi, hỏi xong thì ẩn', async ({ browser }) => {
  const page = await (await browser.newContext(PHONE)).newPage()
  await page.goto('/?name=Kinh')
  const button = page.getByTestId('install')
  await expect(page.getByTestId('home')).toBeVisible()
  await page.evaluate(() => {
    const invite = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => void (document.title = 'đã hỏi') })
    dispatchEvent(invite)
  })
  await expect(button).toHaveText('Cài game vào máy')
  await button.click()
  await expect(page).toHaveTitle('đã hỏi')
  await expect(button).toHaveCount(0)
})

test('CN-25/AC-29: iPhone thì nút Cài game chỉ cách thêm từ nút Chia sẻ', async ({ browser }) => {
  const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
  const page = await (await browser.newContext({ ...PHONE, userAgent })).newPage()
  await page.goto('/?name=Kinh')
  await page.getByTestId('install').click()
  await expect(page.getByTestId('install-guide')).toContainText('Chia sẻ')
})
