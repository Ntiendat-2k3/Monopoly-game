import { parseArgs } from 'node:util'
import { parseTweak, withTweaks, type Tweak } from './board'
import { simulate } from './game'
import { report } from './report'

const USAGE = `Cách dùng: pnpm mo-phong [--nguoi 2|3|4] [--van 2000] [--hat 1] [--khong-giao-dich] [--sua <khu>.<gia|thue|xay>=<hệ số>]…
Ví dụ: pnpm mo-phong --nguoi 4 --sua thuong-tang.thue=1.2 --sua thuong-tang.xay=0.8`

function whole(name: string, text: string, min: number, max: number): number {
  const v = Number(text)
  if (!Number.isInteger(v) || v < min || v > max) throw new Error(`--${name} ${text}: cần số nguyên từ ${min} đến ${max}`)
  return v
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
    },
  })
  return {
    players: whole('nguoi', values.nguoi, 2, 4),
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

const { players, games, seed, trade, tweaks } = options
const results = withTweaks(tweaks, () => Array.from({ length: games }, (_, i) => simulate({ seed: seed + i, players, trade })))
const notes = [trade ? '' : 'không giao dịch', ...tweaks.map((t) => `${t.district}.${t.what} × ${t.factor}`)].filter(Boolean)
if (notes.length) console.log(`Thử: ${notes.join(', ')}\n`)
console.log(report(results))
