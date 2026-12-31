import { parseArgs } from 'node:util'
import type { IslePick } from '@benden/rules'
import { parseTweak, withTweaks, type Tweak } from './board'
import { HAPPENINGS, simulate, type FromRound, type Happening } from './game'
import { report } from './report'

const USAGE = `Cách dùng: pnpm mo-phong [--nguoi 2|3|4] [--van 2000] [--hat 1] [--khong-giao-dich] [--khong-vay] [--khong <chuyện>]… [--dao vo|bay|tet] [--sua <khu>.<gia|thue|xay>=<hệ số>]…
                 [--tien-dau <CR theo thứ tự đi>] [--luong-dau <CR lần lương đầu, theo thứ tự đi>]
                 [--luong-tu <vòng>=<CR>]… [--thue-tu <vòng>=<hệ số>]…
Chuyện lúc sang vòng tắt được: rong, cong, trom, cua-troi, bao, ba-con, vo-dao, ma, rong-con, chuc-phuc, may, nuoc-dang, gop-den, giao-thua, dang-le, lan, li-xi; --khong tat-ca là tắt hết.
Ví dụ: pnpm mo-phong --nguoi 4 --sua dinh-xa-hoi.thue=1.2 --sua dinh-xa-hoi.xay=0.8
       pnpm mo-phong --nguoi 4 --tien-dau 2000,2020,2040,2060
       pnpm mo-phong --nguoi 4 --luong-tu 20=100 --thue-tu 20=1.5 --thue-tu 30=2
Có --thue-tu thì bỏ luật thuê tăng theo vòng; --thue-tu 1=1 là thuê không đổi suốt ván.`

function whole(name: string, text: string, min: number, max: number): number {
  const v = Number(text)
  if (!Number.isInteger(v) || v < min || v > max) throw new Error(`--${name} ${text}: cần số nguyên từ ${min} đến ${max}`)
  return v
}

/** Đọc `1500,1520`: mỗi người một số, theo thứ tự đi. */
function perSeat(name: string, text: string | undefined, players: number): number[] | undefined {
  if (text === undefined) return undefined
  const parts = text.split(',')
  if (parts.length !== players || parts.some((p) => !/^\d{1,6}$/.test(p)))
    throw new Error(`--${name} ${text}: cần ${players} số nguyên không âm, cách nhau bằng dấu phẩy`)
  return parts.map(Number)
}

/** Đọc `20=1.5`: từ vòng 20 trở đi dùng 1.5. */
function fromRound(name: string, text: string, value: RegExp, what: string): FromRound {
  const [round = '', v = '', ...rest] = text.split('=')
  if (rest.length || !/^[1-9]\d{0,2}$/.test(round) || !value.test(v)) throw new Error(`--${name} ${text}: cần dạng <vòng>=<${what}>`)
  return { round: Number(round), value: Number(v) }
}

function happenings(names: readonly string[]): Happening[] {
  if (names.includes('tat-ca')) return [...HAPPENINGS]
  const wrong = names.find((n) => !(HAPPENINGS as readonly string[]).includes(n))
  if (wrong !== undefined) throw new Error(`--khong ${wrong}: cần một trong ${HAPPENINGS.join(', ')}, tat-ca`)
  return names as Happening[]
}

/** Kiểu đảo từ vòng 21: vỡ bốn, bay lên trời hay map Tết; bỏ trống thì ngẫu nhiên. */
function isleOf(text: string | undefined): IslePick | undefined {
  if (text === undefined) return undefined
  const isle = ({ vo: 'broken', bay: 'sky', tet: 'tet' } as const)[text]
  if (!isle) throw new Error(`--dao ${text}: cần vo, bay hoặc tet`)
  return isle
}

function read() {
  const { values } = parseArgs({
    // pnpm chuyển cả dấu "--" xuống khi người dùng gõ nó.
    args: process.argv.slice(2).filter((a) => a !== '--'),
    options: {
      nguoi: { type: 'string', default: '4' },
      van: { type: 'string', default: '2000' },
      hat: { type: 'string', default: '1' },
      'khong-giao-dich': { type: 'boolean', default: false },
      'khong-vay': { type: 'boolean', default: false },
      khong: { type: 'string', multiple: true, default: [] },
      dao: { type: 'string' },
      sua: { type: 'string', multiple: true, default: [] },
      'tien-dau': { type: 'string' },
      'luong-dau': { type: 'string' },
      'luong-tu': { type: 'string', multiple: true, default: [] },
      'thue-tu': { type: 'string', multiple: true, default: [] },
    },
  })
  const players = whole('nguoi', values.nguoi, 2, 4)
  return {
    players,
    startCredits: perSeat('tien-dau', values['tien-dau'], players),
    firstSalary: perSeat('luong-dau', values['luong-dau'], players),
    salaryFrom: values['luong-tu'].map((t) => fromRound('luong-tu', t, /^\d{1,6}$/, 'CR, số nguyên')),
    rentFrom: values['thue-tu'].map((t) => fromRound('thue-tu', t, /^\d+(\.\d+)?$/, 'hệ số')),
    games: whole('van', values.van, 1, 100_000),
    seed: whole('hat', values.hat, 0, 1_000_000_000),
    trade: !values['khong-giao-dich'],
    loans: values['khong-vay'] ? { bank: false, friends: false, beg: false } : undefined,
    without: happenings(values.khong),
    isle: isleOf(values.dao),
    tweaks: values.sua.map(parseTweak) as Tweak[],
  }
}

let options: ReturnType<typeof read>
try {
  options = read()
} catch (err) {
  console.error(`${(err as Error).message}\n\n${USAGE}`)
  process.exit(1)
}

const { players, games, seed, trade, loans, without, isle, tweaks, startCredits, firstSalary, salaryFrom, rentFrom } = options
const results = withTweaks(tweaks, () =>
  Array.from({ length: games }, (_, i) => simulate({ seed: seed + i, players, trade, loans, without, isle, startCredits, firstSalary, salaryFrom, rentFrom })),
)
const notes = [
  trade ? '' : 'không giao dịch',
  loans ? 'không cho vay' : '',
  isle ? { broken: 'đảo vỡ bốn', sky: 'đảo bay', tet: 'map Tết' }[isle] : '',
  without.length ? `không có ${without.join(', ')}` : '',
  startCredits ? `tiền đầu ván ${startCredits.join(' / ')}` : '',
  firstSalary ? `lương lần đầu ${firstSalary.join(' / ')}` : '',
  ...salaryFrom.map((x) => `lương ${x.value} từ vòng ${x.round}`),
  ...rentFrom.map((x) => `thuê × ${x.value} từ vòng ${x.round}`),
  ...tweaks.map((t) => `${t.district}.${t.what} × ${t.factor}`),
].filter(Boolean)
if (notes.length) console.log(`Thử: ${notes.join(', ')}\n`)
console.log(report(results))
