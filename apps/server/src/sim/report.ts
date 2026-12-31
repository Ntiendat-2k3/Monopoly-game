import { DISTRICTS, type DistrictId } from '@benden/rules'
import { HAPPENINGS, STYLES, type Happening, type SimResult, type Style } from './game'

const DISTRICT_NAMES: Record<DistrictId, string> = {
  'xom-cuoi-thang': 'Xóm Cuối Tháng',
  'pho-an-vat': 'Phố Ăn Vặt',
  'khu-cong-so': 'Khu Công Sở',
  'khu-song-ao': 'Khu Sống Ảo',
  'mien-tinh-truong': 'Miền Tình Trường',
  'lang-thi-phi': 'Làng Thị Phi',
  'khu-dai-gia': 'Khu Đại Gia',
  'dinh-xa-hoi': 'Đỉnh Xã Hội',
}
const STYLE_NAMES: Record<Style, string> = { 'can-than': 'cẩn thận', 'vua-phai': 'vừa phải', lieu: 'liều' }

const HAPPENING_NAMES: Record<Happening, string> = {
  rong: 'Rồng phun nước',
  cong: 'Rồng đòi cống',
  trom: 'Tên trộm chạy',
  'cua-troi': 'Của trôi dạt',
  bao: 'Bão',
  'ba-con': 'Bà con thương',
  'vo-dao': 'Bàn đổi hình ở vòng 21',
  ma: 'Ma cháy túi hù',
  'rong-con': 'Rồng con ăn',
  'chuc-phuc': 'Về nhà được chúc phúc',
  may: 'Ô mây, ô sen',
  'nuoc-dang': 'Nước dâng, khỏi trả thuê',
  'gop-den': 'Góp bắc lồng đèn',
  'giao-thua': 'Giao thừa',
  'dang-le': 'Dâng lễ ở đình',
  lan: 'Mừng lân',
  'li-xi': 'Lì xì',
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)
const at = (xs: readonly number[], q: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * q))] ?? NaN
const num = (x: number, digits = 0) => (Number.isFinite(x) ? x.toFixed(digits) : '–')
/** Tỷ lệ kèm sai số 95%. */
const rate = (hits: number, n: number) => {
  if (n === 0) return '–'
  const p = hits / n
  return `${num(p * 100, 1)}% ±${num(196 * Math.sqrt((p * (1 - p)) / n), 1)}`
}
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n')

/** Báo cáo Markdown của một loạt ván cùng số người (AC-05). */
export function report(results: readonly SimResult[]): string {
  const n = results.length
  const players = results[0]?.styles.length ?? 0
  const done = results.filter((r) => r.winner >= 0)
  const rounds = done.map((r) => r.rounds)
  const waits = done.filter((r) => players > 2 && r.firstOutTurn > 0).map((r) => ((r.turns - r.firstOutTurn) / r.turns) * 100)
  const gaps = results.flatMap((r) => r.ownerChanges.slice(1).map((v, i) => v - r.ownerChanges[i]!))
  const districtRounds = results.filter((r) => r.firstDistrictRound > 0).map((r) => r.firstDistrictRound)
  const moneyAt = (round: number) => {
    const alive = results.filter((r) => r.money.length >= round)
    return `${num(mean(alive.map((r) => r.money[round - 1]!)))} (${num((alive.length / n) * 100)}% ván còn chơi)`
  }

  const parts = [
    `${n} ván, ${players} người`,
    table(
      ['Chỉ số', 'Giá trị'],
      [
        ['Số vòng tới khi xong: 10% / giữa / 90%', [0.1, 0.5, 0.9].map((q) => num(at(rounds, q))).join(' / ')],
        ['Chưa kết thúc sau số vòng tối đa', rate(n - done.length, n)],
        ['Ván có người đủ khu; vòng giữa của lần đầu', `${rate(districtRounds.length, n)}; vòng ${num(at(districtRounds, 0.5))}`],
        ['Giao dịch mỗi ván', num(mean(results.map((r) => r.trades)), 1)],
        ['Mua lại đất, chọn hội chợ mỗi ván', `${num(mean(results.map((r) => r.takeOvers)), 1)}; ${num(mean(results.map((r) => r.festivals)), 1)}`],
        ['Số vòng giữa hai lần đổi chủ: giữa / 90%', `${num(at(gaps, 0.5))} / ${num(at(gaps, 0.9))}`],
        ['Phần ván người bị loại đầu tiên phải ngồi chờ', waits.length ? `${num(at(waits, 0.5))}% (giữa), ${num(at(waits, 0.9))}% (90%)` : '–'],
        ...[1, 10, 20, 40, 80].map((r) => [`CR lưu hành ở vòng ${r}`, moneyAt(r)]),
      ],
    ),
    table(
      ['Chuyện lúc sang vòng', 'Lần mỗi ván', 'CR mỗi lần'],
      [
        ...HAPPENINGS.map((h) => {
          const times = results.reduce((s, r) => s + r.events[h].times, 0)
          return [HAPPENING_NAMES[h], num(times / n, 1), num(results.reduce((s, r) => s + r.events[h].moved, 0) / times)]
        }),
        ['Bắt được trộm', num(mean(results.map((r) => r.caught.times)), 1), num(results.reduce((s, r) => s + r.caught.loot, 0) / results.reduce((s, r) => s + r.caught.times, 0))],
        ['Bị sóng đẩy khỏi khe', num(mean(results.map((r) => r.rifts.pushed)), 1), '–'],
        ['Vào ô khe; vảy đỡ', num(mean(results.map((r) => r.rifts.visits.reduce((a, b) => a + b, 0))), 1), num(mean(results.map((r) => r.rifts.shielded)))],
        ['Lên vòng sen; thuê được giảm', num(mean(results.map((r) => r.sky.climbs)), 1), num(mean(results.map((r) => r.sky.cut)))],
        ['Tiền mừng ngoài lượt', num(mean(results.map((r) => r.sky.visited)), 1), num(results.reduce((s, r) => s + r.sky.visitPaid, 0) / results.reduce((s, r) => s + r.sky.visited, 0))],
        ['Góp cống thiếu', num(mean(results.map((r) => r.shortTributes)), 1), '–'],
      ],
    ),
    table(
      ['Thứ tự đi', 'Thắng'],
      Array.from({ length: players }, (_, i) => [String(i + 1), rate(done.filter((r) => r.winner === i).length, done.length)]),
    ),
    table(
      ['Kiểu chơi', 'Thắng khi ngồi ghế đó'],
      (Object.keys(STYLES) as Style[]).map((style) => {
        const seats = done.reduce((s, r) => s + r.styles.filter((x) => x === style).length, 0)
        return [STYLE_NAMES[style], rate(done.filter((r) => r.styles[r.winner] === style).length, seats)]
      }),
    ),
    table(
      ['Khu', 'Lần đứng mỗi ván', 'CR bỏ ra', 'Thuê thu', 'Thuê / bỏ ra', 'Có người đủ khu', 'Người đủ khu đầu tiên thắng'],
      DISTRICTS.map((d) => {
        const spent = mean(results.map((r) => r.districts[d].spent))
        const rent = mean(results.map((r) => r.districts[d].rent))
        const owned = results.filter((r) => r.districts[d].firstOwner >= 0)
        const finished = owned.filter((r) => r.winner >= 0)
        return [
          DISTRICT_NAMES[d],
          num(mean(results.map((r) => r.districts[d].visits)), 1),
          num(spent),
          num(rent),
          num(rent / spent, 2),
          rate(owned.length, n),
          rate(finished.filter((r) => r.winner === r.districts[d].firstOwner).length, finished.length),
        ]
      }),
    ),
  ]
  return parts.join('\n\n')
}
