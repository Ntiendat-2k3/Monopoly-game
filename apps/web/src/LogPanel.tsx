import { memo } from 'react'
import { buildCostOf, pieceAt, tileAt } from '@benden/rules'
import type { GameSnapshot, LogEntry } from '@benden/protocol'
import { cr, floodedTiles, isTreat } from './text'
import { driftLog, driftTitle } from './tetText'

/** Dòng nhật ký để hiện: mua rồi xây ngay trong một lần ghé thì gộp làm một. */
export type LogLine = LogEntry & { built?: boolean; /** Đổi gì lấy gì, cho thẻ báo giao dịch */ note?: string }

export function mergeLog(log: readonly LogEntry[]): LogLine[] {
  const lines: LogLine[] = []
  for (const e of log) {
    const last = lines[lines.length - 1]
    if (e.reason === 'build' && last?.reason === 'buy' && last.seq === e.seq - 1 && last.tile === e.tile && last.from === e.from) {
      lines[lines.length - 1] = { ...last, seq: e.seq, amount: last.amount + e.amount, built: true }
    } else lines.push(e)
  }
  return lines
}

/** Câu của một dòng nhật ký, đủ lý do (BR-08); số CR hiện riêng ở cuối dòng. */
function logText(snapshot: GameSnapshot, me: string | null, e: LogLine): string {
  const name = (id: string) => (id === me ? 'Bạn' : (snapshot.players[id]?.name ?? '?'))
  const other = (id: string) => (id === me ? 'bạn' : name(id))
  const from = name(e.from)
  const to = name(e.to)
  const tile = tileAt(e.tile)?.name ?? ''
  const levels = e.tile >= 0 && buildCostOf(e.tile) > 0 ? Math.round(e.amount / buildCostOf(e.tile)) : 1
  switch (e.reason) {
    case 'salary':
      return `${to} qua Lãnh Lương`
    case 'buy':
      return e.built ? `${from} mua ${tile}, xây 1 nhà` : `${from} mua ${tile}`
    case 'takeover':
      return `${from} mua lại ${tile} của ${other(e.to)}`
    case 'rent':
      if (isTreat(e.tile)) return `${from} đưa tiền mừng ${e.to === me ? 'bạn' : to}, ${tile}`
      return e.to === me ? `${from} trả thuê ${tile}` : `${from} trả ${e.to ? to : 'ngân hàng'} tiền thuê ${tile}`
    case 'fee':
      return tile ? `${from} vào ô ${tile}` : `${from} trả phí`
    case 'card':
      if (e.from && e.to) return `${from} đưa ${other(e.to)} vì lá thẻ`
      return e.to ? `${to} rút thẻ được tiền` : `${from} rút thẻ mất tiền`
    case 'card-move':
      return `${from} rút thẻ, tới ${tile}`
    case 'card-up':
      return `${from} rút thẻ, thêm nhà ở ${tile}`
    case 'card-down':
      return `${from} rút thẻ, mất nhà ở ${tile}`
    case 'spared':
      return `${from} vào ${tile}${e.to === me ? ' của bạn' : ''}, ra đôi nên khỏi trả thuê`
    case 'refuse':
      return `${from} không chịu đi với cai ngục`
    case 'signal':
      return `${from} trả tiền rời Đảo Mất Sóng`
    case 'build':
      return `${from} xây ${levels} cấp ở ${tile}`
    case 'festival':
      return `${from} mở hội chợ ở ${tile}`
    case 'sell':
      return `${to} bán nhà ở ${tile}`
    case 'sell-land':
      return `${to} bán ${tile}`
    case 'trade':
      return `${from} trả ${other(e.to)} khi giao dịch`
    case 'spray':
      return 'Rồng phun nước, mỗi nhà một phần'
    case 'snatch':
      return `Rồng quắp tiền của ${other(e.from)}`
    case 'tribute':
      return `${from} góp cống cho rồng`
    case 'thief':
      return `Tên trộm chạy tới ${tile}`
    case 'rob':
      return `Trộm móc túi ${other(e.from)}`
    case 'catch':
      return `${to} tóm được trộm, lấy cả bao`
    case 'drift-in':
      return driftTitle(snapshot.isle, tile)
    case 'drift':
      return driftLog(snapshot.isle, e.from ? from : to, tile, !!e.from)
    case 'storm-warn':
      return `Có tin bão, vòng sau vào phía ${tile}`
    case 'storm':
      return `Bão giật mất một cấp ở ${tile} của ${other(e.from)}`
    case 'kin':
      return `Bà con thương, dúi cho ${other(e.to)} ít tiền`
    case 'gift':
      return `${from} lì xì ${other(e.to)}`
    case 'loan':
      return e.from ? `${from} cho ${other(e.to)} vay` : `${to} vay ngân hàng`
    case 'repay':
      return `${from} trả nợ ${e.to ? other(e.to) : 'ngân hàng'}`
    case 'seize':
      return `${from} không trả được nợ, ${tile} về ${e.to ? other(e.to) : 'ngân hàng'}`
    case 'extend':
      return `${to} cho ${other(e.from)} khất nợ`
    case 'owe':
      return `${to} cho ${other(e.from)} ghi nợ tiền thuê`
    case 'mercy':
      return `${to} bớt nửa tiền thuê cho ${other(e.from)}`
    case 'bankrupt':
      if (!e.from) return `${to} nhận tiền bán nhà của người phá sản`
      return e.to ? `${from} phá sản, tiền về ${other(e.to)}` : `${from} phá sản`
    case 'surrender':
      return `${from} bỏ cuộc`
    case 'removed':
      return `${from} vắng, được cho rời ván`
    case 'transfer':
      return `${from} bị tóm, ra Đảo Mất Sóng`
    case 'triple-double':
      return `${from} ra đôi lần thứ ba, ra Đảo Mất Sóng`
    case 'lost-card':
      return `${from} rút thẻ, ra Đảo Mất Sóng`
    case 'anger':
      return 'Rồng nổi giận, vòng sau đảo đổi hình'
    case 'sink':
      return 'Rồng dìm đảo, đảo vỡ làm bốn'
    case 'quake':
      return `Đảo chìm, ${tile} của ${other(e.from)} mất một cấp`
    case 'wave':
      return `Sóng dội qua khe, đẩy ${other(e.from)} lùi về ${tile}`
    case 'scale':
      return `${from} nhặt được Vảy Rồng`
    case 'shield':
      return `Vảy Rồng đỡ cho ${other(e.from)} tiền thuê ${tile}`
    case 'whirl':
      return `${from} bị cuốn tới ${tile}`
    case 'treasure':
      return `${to} mở Kho Báu`
    case 'blow':
      return `${from} mượn hơi rồng thổi ${other(e.to)} lùi về ${tile}`
    case 'swap':
      return `${from} đổi chỗ với ${other(e.to)}`
    case 'pearl':
      return `${from} được Ngọc Rồng, tung thêm lượt`
    case 'scare':
      return e.to ? `${from} bị ma hù ở ${tile}, rơi tiền cho ${other(e.to)}` : `${from} giật mình vì ma ở ${tile}`
    case 'ride':
      return `${from} cưỡi rồng tới ${tile}`
    case 'flood':
      return `Nước dâng ngập ô ${floodedTiles(pieceAt(e.tile))}, dừng ở đó khỏi trả thuê`
    case 'ebb':
      return 'Nước rút hẳn, ô nào cũng thu thuê như thường'
    case 'lift':
      return 'Rồng kéo cả đảo bay lên trời'
    case 'tet':
      return 'Cả làng về ăn Tết'
    case 'lanterns':
      return `${from} góp tiền bắc lồng đèn`
    case 'new-year':
      return 'Giao thừa, mỗi nhà được mừng'
    case 'offering':
      return `${from} dâng lễ ở đình`
    case 'lion':
      return `Lân tới ${tile}, ${e.from === me ? 'bạn' : from} mừng lân`
    case 'lucky':
      return `${to} được lì xì`
    case 'crack':
      return 'Trứng rồng nứt thêm một vết'
    case 'hatch':
      return 'Trứng rồng nở'
    case 'feed':
      return `${from} góp tiền nuôi rồng con`
    case 'perch':
      return `Rồng con đậu lên ${tile}, ai vào cũng khỏi trả thuê`
    case 'bless':
      return `${to} được rồng chúc phúc ở ${tile}`
    case 'free':
      return `${from} vào ${tile}, khỏi trả thuê`
    case 'half':
      return `${from} dùng thẻ Nửa Thuê ở ${tile}`
    case 'peach':
      return tile ? `${to} ăn Đào Tiên, ${tile} thêm một cấp` : `${to} ăn Đào Tiên mà chưa có ô nào để xây`
    case 'lock':
      return `${from} khóa ${tile} của ${other(e.to)}`
    case 'bell':
      return `${to} rung Chuông Trời đòi tiền mừng`
    case 'wind':
      return `Gió Lành đưa ${other(e.from)} tới ${tile}`
    case 'rainbow':
      return `${to} được Cầu Vồng, lượt sau tự chọn số ô`
    case 'thunder':
      return tile ? `Sét Trời đánh ${tile}${e.from ? ` của ${other(e.from)}` : ''}, mất một cấp` : 'Sét Trời đánh mà chưa có nhà nào'
    case 'mirror':
      return `${from} soi Gương Thần, tới ${tile}`
    case 'pardon':
      return `${to} ngồi Tòa Sen, lần đòi cống tới khỏi góp`
    case 'pardoned':
      return `Tòa Sen đỡ cống cho ${other(e.from)}`
    case 'star':
      return `${to} được thẻ Nửa Thuê`
    case 'comet':
      return `${from} kéo ${other(e.to)} về ${tile}`
    case 'eclipse':
      return `${to} gọi Nguyệt Thực, vòng này thuê còn nửa`
    case 'climb':
      return `${from} lên vòng sen`
    case 'descend':
      return `${from} xuống ${tile}`
    case 'steer':
      return `${from} đi Cầu Vồng, tự chọn số ô`
  }
}

/** Dấu theo người xem; khoản của người khác thì không dấu. */
export function signed(e: LogEntry, me: string | null): { text: string; tone: string } {
  if (e.amount === 0) return { text: '', tone: '' }
  if (e.from === me) return { text: `−${cr(e.amount)}`, tone: 'out' }
  if (e.reason === 'spray' || e.reason === 'new-year') return { text: `+${cr(e.amount)}`, tone: 'in' }
  if (e.to === me) return { text: `+${cr(e.amount)}`, tone: 'in' }
  return { text: cr(e.amount), tone: '' }
}

/** Nhật ký biến động tiền, dòng mới nhất trên cùng (YC-31). */
export const LogPanel = memo(function LogPanel({ snapshot, me }: { snapshot: GameSnapshot; me: string | null }) {
  return (
    <div className="log">
      {snapshot.log.length === 0 && <p className="intro">Chưa có khoản nào</p>}
      <ol data-testid="log">
        {mergeLog(snapshot.log).reverse().map((e) => {
          const { text, tone } = signed(e, me)
          return (
            <li key={e.seq} data-testid="log-row">
              <span>{logText(snapshot, me, e)}</span>
              <span className={`amount ${tone}`}>{text}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
})
