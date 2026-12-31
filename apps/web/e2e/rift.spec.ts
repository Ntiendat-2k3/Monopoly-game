import { expect, type Locator } from '@playwright/test'
import { openGame, stage, test } from './helpers'

/** Nhãn ô nằm yên chưa: bàn đổi khung nhìn xong thì nhãn mới tới đúng chỗ. */
async function restingBox(label: Locator) {
  let last = ''
  await expect
    .poll(async () => {
      const box = await label.boundingBox()
      const now = JSON.stringify(box)
      const still = now === last && box !== null && box.x > 5 && box.y > 5
      last = now
      return still
    }, { timeout: 20_000, intervals: [400] })
    .toBe(true)
  return (await label.boundingBox())!
}

test('CN-39/AC-19: sang vòng 21 cả hai thấy đảo vỡ, vào Kho Báu thì được 100 CR', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turn: 'Muc', turnStep: 'end', round: 20, players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } }, owners: { 1: 'Kinh', 6: 'Muc' }, levels: { 1: 2 } })
  await b.getByTestId('end-turn').click()
  // Từ CN-41 chủ phòng chọn kiểu đảo; để trống thì máy chọn ngẫu nhiên.
  await a.getByTestId('isle-broken').click({ timeout: 20_000 })
  await a.getByTestId('pick-isle').click()
  for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText('Đảo vỡ làm bốn, thêm tám ô!', { timeout: 30_000 })
  await expect(a.getByTestId('told')).toContainText('của bạn')
  await expect(a.getByTestId('roll')).toBeEnabled({ timeout: 30_000 })

  await stage(a, { turnStep: 'ride', players: { Kinh: { position: 47 } } })
  await a.getByTestId('ride-option-42').click()
  await a.getByTestId('ride-to').click()
  await expect(a.getByTestId('told')).toContainText('Kho Báu')
  await expect(a.getByTestId('told')).toContainText(/\+100\sCR/)
  await expect(b.getByTestId('told')).toContainText('Kho Báu')
})

test('CN-39/AC-20: Hơi Rồng thổi Mực lùi ba ô, Cưỡi Rồng bay tới ô 1 thì được mua', async ({ browser }) => {
  const { a, b } = await openGame(browser, { isle: 'broken', round: 21, turnStep: 'blow', players: { Kinh: { credits: 1000, position: 44 }, Muc: { credits: 1000, position: 12 } } })
  await expect(b.getByTestId('roll')).toBeDisabled()
  await a.getByTestId('point-Muc').click()
  await expect(a.getByTestId('told')).toContainText('Bạn thổi Muc lùi 3 ô')
  await expect(b.getByTestId('told')).toContainText('Kinh thổi bạn lùi 3 ô')

  await stage(a, { turnStep: 'ride', players: { Kinh: { position: 47 } } })
  await a.getByTestId('ride-option-1').click()
  await a.getByTestId('ride-to').click()
  await expect(a.getByTestId('offer')).toBeVisible()
  await expect(b.getByTestId('told')).toContainText('Kinh cưỡi rồng')
})

test('CN-39/AC-21: đảo đã vỡ, chạm vào ô khe hay ô trên mảnh đã dạt đều ra đúng ô đó', async ({ browser }) => {
  const { a } = await openGame(browser, { isle: 'broken', round: 22, levels: { 21: 5 }, owners: { 21: 'Muc' } }, { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
  for (const name of ['Kho Báu', 'Cưỡi Rồng', 'Quán Bún Quát', 'Xoáy Nước']) {
    const box = await restingBox(a.locator('.tile-label', { hasText: name }))
    await a.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await expect(a.getByTestId('tile-info')).toContainText(name)
    await a.getByTestId('tile-close').click()
  }
})

test('CN-39/AC-30: sang vòng 45 cả hai thấy nước dâng; vào ô ngập của Mực thì khỏi trả thuê', async ({ browser }) => {
  const { a, b } = await openGame(browser, { isle: 'broken', turn: 'Muc', turnStep: 'end', round: 44, players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } }, owners: { 1: 'Muc' } })
  await b.getByTestId('end-turn').click()
  for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText('Nước dâng ngập ô', { timeout: 30_000 })
  await expect(a.getByTestId('roll')).toBeEnabled({ timeout: 30_000 })

  await stage(a, { turnStep: 'ride', flood: 0, players: { Kinh: { position: 47, credits: 1000 } } })
  await a.getByTestId('ride-option-1').click()
  await a.getByTestId('ride-to').click()
  await expect(a.getByTestId('told')).toContainText('Bạn khỏi trả thuê')
  await expect(a.getByTestId('told')).toContainText('Ô này đang ngập nước')
})
