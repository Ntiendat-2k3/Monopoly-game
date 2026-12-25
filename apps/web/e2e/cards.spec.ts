import { expect, type Page } from '@playwright/test'
import { openGame, stage, test } from './helpers'

test('CN-07/AC-27: bốn lá úp, chọn một thì lật ra, hai trang cùng thấy lá đó', async ({ browser }) => {
  const { a, b } = await openGame(browser, { turnStep: 'card', players: { Kinh: { position: 2 } } })
  const table = a.getByTestId('pick-card')
  await expect(table).toContainText('Hên Xui')
  await expect(table.getByRole('button')).toHaveCount(4)
  await expect(b.getByText('Kinh đang tính chọn lá Hên Xui nào')).toBeVisible()
  await expect(b.getByTestId('pick-card')).toHaveCount(0)

  await a.getByTestId('card-2').click()
  await expect(table.getByRole('button')).toHaveCount(0)
  const name = (await a.getByTestId('card-taken').locator('strong').textContent())!
  expect(await table.locator('li').nth(2).textContent()).toContain(name)
  const words = await table.locator('li strong').allTextContents()
  expect(new Set(words).size).toBe(4)
  await expect(table).toHaveCount(0)
  for (const p of [a, b]) await expect(p.getByTestId('last-card')).toContainText(`Kinh rút ${name}: `)
})

/** `who` đang chọn lá ở ô `position`, lá `card` nằm ở chỗ thứ nhất; ai cũng có 2.000. */
const drawing = (who: string, card: string, position: number) => ({ card, turn: who, turnStep: 'card', players: { Kinh: { position: 20, credits: 2000 }, Muc: { position: 20, credits: 2000 }, [who]: { position, credits: 2000 } } })
/** Trang kia thấy bước chọn lá rồi mới bấm: hai thay đổi tới cùng một nhịp vẽ thì game bỏ qua phần diễn lại. */
const sawPicking = (page: Page, who: string) => expect(page.getByText(`${who} đang tính chọn lá`)).toBeVisible()
const cashOf = (page: Page, mine: boolean) => page.locator(mine ? '.mine .cash' : '.players .cash')

test('CN-07/AC-29: chủ phòng hay khách rút cũng vậy, lá đóng lại thì cả hai trang thấy tiền đổi và thẻ báo', async ({ browser }) => {
  const { a, b } = await openGame(browser, {})
  for (const [who, drawer, other] of [['Kinh', a, b], ['Muc', b, a]] as const)
    for (const [card, position, name, sign, left] of [['troi-oi-1', 7, 'Vượt đèn đỏ', '−200', '1.800'], ['hen-xui-1', 2, 'Trúng số giải khuyến khích', '\\+200', '2.200']] as const) {
      await stage(a, drawing(who, card, position))
      await sawPicking(other, who)
      await drawer.getByTestId('card-0').click()
      await expect(drawer.getByTestId('card-taken')).toContainText(name)
      // Lá còn che màn hình: tiền chưa đổi vội.
      for (const p of [drawer, other]) await expect(cashOf(p, p === drawer)).toContainText('2.000')
      await expect(drawer.getByTestId('pick-card')).toHaveCount(0)
      await expect(drawer.getByTestId('told')).toContainText(`Bạn rút ${name}`)
      await expect(other.getByTestId('told')).toContainText(`${who} rút ${name}`)
      for (const p of [drawer, other]) {
        await expect(p.getByTestId('told')).toContainText(new RegExp(`${sign}\\sCR`))
        await expect(cashOf(p, p === drawer)).toContainText(left)
      }
    }
})

test('CN-07/AC-30: lá đưa tới ô phạt thì báo cả tiền phạt; lá không trừ gì thì nói vì sao', async ({ browser }) => {
  const { a, b } = await openGame(browser, {})
  await stage(a, drawing('Kinh', 'troi-oi-7', 7))
  await sawPicking(b, 'Kinh')
  await a.getByTestId('card-0').click()
  await expect(a.getByTestId('told')).toContainText(/Tới Phạt Nguội.*−100\sCR/)
  await expect(b.getByTestId('told')).toContainText(/Kinh rút Quên đồ ở nhà.*−100\sCR/)

  await stage(a, drawing('Muc', 'troi-oi-4', 7))
  await sawPicking(a, 'Muc')
  await b.getByTestId('card-0').click()
  for (const p of [a, b]) await expect(p.getByTestId('told')).toContainText('Chưa có nhà nên khỏi trả')
  await expect(cashOf(b, true)).toContainText('2.000')
})
