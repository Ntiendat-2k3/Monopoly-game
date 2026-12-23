import { parseArgs } from 'node:util'
import { parseTweak, withTweaks, type Tweak } from './board'
import { simulate } from './game'
import { report } from './report'

const USAGE = `Cách dùng: pnpm mo-phong [--nguoi 2|3|4] [--van 2000] [--hat 1] [--khong-giao-dich] [--sua <khu>.<gia|thue|xay>=<hệ số>]…
                 [--tien-dau <CR theo thứ tự đi>] [--luong-dau <CR lần lương đầu, theo thứ tự đi>]
Ví dụ: pnpm mo-phong --nguoi 4 --sua thuong-tang.thue=1.2 --sua thuong-tang.xay=0.8
       pnpm mo-phong --nguoi 4 --tien-dau 1500,1520,1540,1560`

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

function read() {
  const { values } = parseArgs({
    // pnpm chuyển cả dấu "--" xuống khi người dùng gõ nó.
    args: process.argv.slice(2).filter((a) => a !== '--'),
    options: {
      nguoi: { type: 'string', default: '4' },
      van: { type: 'string', default: '2000' },
      hat: { type: 'string', default: '1' },
      'khong-giao-dich': { type: 'boolean', default: false },
      sua: { type: 'string', multiple: true, default: [] },
      'tien-dau': { type: 'string' },
      'luong-dau': { type: 'string' },
    },
  })
  const players = whole('nguoi', values.nguoi, 2, 4)
  return {
    players,
    startCredits: perSeat('tien-dau', values['tien-dau'], players),
    firstSalary: perSeat('luong-dau', values['luong-dau'], players),
    games: whole('van', values.van, 1, 100_000),
    seed: whole('hat', values.hat, 0, 1_000_000_000),
    trade: !values['khong-giao-dich'],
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

const { players, games, seed, trade, tweaks, startCredits, firstSalary } = options
const results = withTweaks(tweaks, () =>
  Array.from({ length: games }, (_, i) => simulate({ seed: seed + i, players, trade, startCredits, firstSalary })),
)
const notes = [
  trade ? '' : 'không giao dịch',
  startCredits ? `tiền đầu ván ${startCredits.join(' / ')}` : '',
  firstSalary ? `lương lần đầu ${firstSalary.join(' / ')}` : '',
  ...tweaks.map((t) => `${t.district}.${t.what} × ${t.factor}`),
].filter(Boolean)
if (notes.length) console.log(`Thử: ${notes.join(', ')}\n`)
console.log(report(results))
