import { expect } from '@playwright/test'
import { openGame, test } from './helpers'

test('CN-03/AC-03: bỏ qua thì ô vẫn chưa ai mua, không ai mất CR, hai trang cùng sang bước kế', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'buy', players: { Kinh: { position: 16 } } })
  await expect(b.getByTestId('actions')).toContainText('Kinh đang tính mua Hồ Sống Ảo không')
  const credits = () => b.getByTestId('position').allTextContents()
  const before = await credits()
  await a.getByTestId('decline').click()
  await expect(a.getByTestId('end-turn')).toBeEnabled()
  await expect(b.getByTestId('actions')).not.toContainText('đang tính mua')
  expect(await credits()).toEqual(before)
  for (const p of [a, b]) for (const row of await p.getByTestId('owned').all()) await expect(row).toHaveText('')
})

test('CN-03/AC-22: thẻ mua ghi khu, tên ô, hai cách mua kèm tiền khách trả', async ({ browser }) => {
  const { a } = await openGame(browser, { turnStep: 'buy', players: { Kinh: { position: 16 } } })
  const card = a.getByTestId('offer')
  for (const text of ['Khu Sống Ảo', 'Hồ Sống Ảo', 'Chưa ai mua']) await expect(card).toContainText(text)
  await expect(a.getByTestId('choice-0')).toHaveText(/Chỉ mua đất180\sCRKhách ghé trả bạn14\sCR/)
  await expect(a.getByTestId('choice-1')).toHaveText(/Mua, xây 1 nhà280\sCRKhách ghé trả bạn70\sCR/)
  await a.getByTestId('choice-0').click()
  await expect(a.getByTestId('buy')).toHaveText('Mua đất 180 CR')
  await a.getByTestId('choice-1').click()
  await expect(a.getByTestId('buy')).toHaveText('Mua và xây 280 CR')
  await expect(a.getByTestId('decline')).toHaveText('Bỏ qua')
})

test('CN-05/AC-18: dừng ở ô của mình thì thẻ xây ghi hai cách, giá và tiền khách trả', async ({ browser }) => {
  const { a } = await openGame(browser, { turnStep: 'build', owners: { 14: 'Kinh' }, levels: { 14: 1 }, players: { Kinh: { position: 14 } } })
  const card = a.getByTestId('build-card')
  await expect(card).toContainText('Đất của bạn, 1 nhà')
  await expect(card).toContainText(/Hiện khách trả 60\sCR\. Có khách sạn thì không ai mua lại được ô này nữa\./)
  await expect(a.getByTestId('choice-0')).toHaveText(/Thêm 1 nhà100\sCRKhách ghé trả bạn180\sCR/)
  await expect(a.getByTestId('choice-1')).toHaveText(/Thêm 2 nhà200\sCRKhách ghé trả bạn375\sCR/)
  await a.getByTestId('choice-0').click()
  await expect(a.getByTestId('build')).toHaveText('Xây thêm 100 CR')
  await a.getByTestId('choice-1').click()
  await expect(a.getByTestId('build')).toHaveText('Xây thêm 200 CR')
  await expect(a.getByTestId('skip-build')).toHaveText('Để sau')
})

test('CN-27/AC-04: thẻ mua lại ghi rõ giá, chủ cũ thấy ai mua và nhận bao nhiêu', async ({ browser }) => {
  const { a, b } = await openGame(browser, {
    turnStep: 'takeover', owners: { 27: 'Muc' }, levels: { 27: 2 }, players: { Kinh: { position: 27, credits: 1540 } },
    lastRent: { tile: 27, payer: 'Kinh', owner: 'Muc', rent: 330, paid: 330, level: 2 },
  })
  const card = a.getByTestId('takeover-card')
  for (const text of ['Của Muc, 2 nhà', 'Bạn vừa trả Muc 330 CR tiền thuê. Muốn mua lại ô này không?', 'Mua lại, giữ cả 2 nhà', '1.120 CR', 'Giá gấp đôi tiền Muc đã bỏ ra: (đất 260 + 2 nhà 300) × 2. Muc không từ chối được.'])
    await expect(card).toContainText(new RegExp(text.replace(/[.?()+]/g, '\\$&').replaceAll(' ', '\\s')))
  await expect(a.getByTestId('decline-takeover')).toHaveText('Thôi')
  await expect(a.getByTestId('takeover')).toHaveText('Mua lại 1.120 CR')
  await a.getByTestId('takeover').click()
  await expect(b.getByTestId('told')).toContainText('Kinh mua lại Phố Bóc Phốt')
  await expect(b.getByTestId('told')).toContainText(/\+1\.120\sCR/)
})
