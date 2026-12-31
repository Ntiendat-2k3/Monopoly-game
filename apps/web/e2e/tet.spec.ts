import { expect, type Page } from '@playwright/test'
import { openGame, stage, test } from './helpers'

const RICH = { players: { Kinh: { credits: 1000 }, Muc: { credits: 1000 } } }

/** Số dư của hai người, đọc trên một trang. */
const purses = async (p: Page) => (await p.locator('[data-testid="player"] .cash').allTextContents()).map((s) => s.split('·')[1]!.replace(/\D/g, '')).sort().join()

test('CN-42/AC-17: chủ phòng chọn Tết, cả hai thấy bàn chữ U nằm trọn trong màn, chạm ô 20 ra đúng ô 20', async ({ browser }) => {
  const { a, b } = await openGame(browser, { ...RICH, turn: 'Muc', turnStep: 'end', round: 20, owners: { 1: 'Kinh', 6: 'Muc' }, levels: { 1: 2 } })
  await b.getByTestId('end-turn').click()
  await expect(b.getByTestId('isle-wait')).toHaveText('Kinh đang chọn kiểu bàn', { timeout: 20_000 })
  await a.getByTestId('isle-tet').click()
  await a.getByTestId('pick-isle').click()
  for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText('Cả làng về ăn Tết', { timeout: 30_000 })
  await expect(a.getByTestId('roll')).toBeEnabled({ timeout: 30_000 })
  await expect(a.getByTestId('round')).toContainText('25 tháng Chạp')

  // Bàn đổi khung nhìn xong thì cả 40 nhãn nằm trong màn.
  const labels = a.locator('.tile-label')
  await expect(labels).toHaveCount(40)
  const boxes = () => labels.evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map((r) => [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]))
  let last = ''
  await expect.poll(async () => {
    const now = JSON.stringify(await boxes())
    const still = now === last
    last = now
    return still
  }, { timeout: 20_000, intervals: [500] }).toBe(true)
  const at = await boxes()
  for (const [i, [x, y]] of at.entries()) expect(x! > 0 && x! < 390 && y! > 0 && y! < 844, `ô ${i} ở ${x}, ${y}`).toBe(true)
  // Chữ U: ô 0 và ô 39 ở phía đình, ô 20 dưới đáy.
  expect(at[20]![1]).toBeGreaterThan(at[0]![1]! + 200)
  expect(at[39]![0]).toBeLessThan(at[0]![0]!)

  await a.locator('canvas').click({ position: { x: at[20]![0]!, y: at[20]![1]! } })
  await expect(a.getByTestId('tile-info')).toContainText('Hội Chợ Quẩy')
})

test('CN-42/AC-18: góp đèn, giao thừa, mùng Một; số dư hai trang khớp', async ({ browser }) => {
  const { a, b } = await openGame(browser, { ...RICH, isle: 'tet', turn: 'Muc', turnStep: 'end', round: 21 })
  const days: [string, string, number][] = [
    ['Bắc lồng đèn, mỗi nhà góp 50 CR', '28 tháng Chạp', 950],
    ['Giao thừa, mỗi nhà được 500 CR', '30 Tết', 1450],
    ['Mùng Một, lân ra sân', 'mùng Một', 1450],
  ]
  for (const [i, [told, day]] of days.entries()) {
    if (i > 0) await stage(a, { turn: 'Muc', turnStep: 'end' })
    await expect(b.getByTestId('end-turn')).toBeEnabled({ timeout: 20_000 })
    await b.getByTestId('end-turn').click()
    for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText(told, { timeout: 30_000 })
    for (const p of [a, b]) await expect(p.getByTestId('round')).toContainText(day)
  }
  // Chưa ai có nhà nên lân chỉ múa ở sân; một trong hai người được lì xì 50.
  for (const p of [a, b]) await expect.poll(() => purses(p), { timeout: 20_000 }).toBe('1450,1500')
})
