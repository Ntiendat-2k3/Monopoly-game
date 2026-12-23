import { memo } from 'react'
import { BOARD, CARD_NAMES, TRANSFER_TILE } from '@benden/rules'
import type { GameSnapshot, LogEntry } from '@benden/protocol'

/** Câu của một dòng nhật ký, đủ lý do (BR-08); số CR hiện riêng ở cuối dòng. */
function logText(snapshot: GameSnapshot, e: LogEntry): string {
  const name = (id: string) => snapshot.players[id]?.name ?? '?'
  const from = name(e.from)
  const to = name(e.to)
  const tile = BOARD[e.tile]?.name ?? ''
  switch (e.reason) {
    case 'salary':
      return `${to} nhận lương`
    case 'buy':
      return `${from} mua ${tile}`
    case 'auction':
      return `${from} trúng đấu giá ${tile}`
    case 'rent':
      return `${from} trả ${e.to ? to : 'ngân hàng'} tiền thuê ${tile}`
    case 'fee':
      return `${from} trả phí hạ tầng`
    case 'card':
      return e.to ? `${to} rút ${CARD_NAMES.courier}` : `${from} rút ${CARD_NAMES.maintenance}`
    case 'signal':
      return `${from} trả phí ra khỏi Mất tín hiệu`
    case 'build':
      return `${from} xây ở ${tile}`
    case 'sell':
      return `${to} bán công trình ở ${tile}`
    case 'mortgage':
      return `${to} thế chấp ${tile}`
    case 'unmortgage':
      return `${from} chuộc ${tile}`
    case 'trade':
      return `${from} trả ${to} khi giao dịch`
    case 'bankrupt':
      if (!e.from) return `${to} nhận nửa phí công trình của người phá sản`
      return e.to ? `${from} phá sản, tiền về ${to}` : `${from} phá sản`
    case 'surrender':
      return `${from} bỏ cuộc`
    case 'removed':
      return `${from} vắng, được cho rời ván`
    case 'transfer':
      return `${from} bị đưa tới ô 09: đứng ô ${BOARD[TRANSFER_TILE]?.name}`
    case 'triple-double':
      return `${from} bị đưa tới ô 09: đôi lần thứ ba`
  }
}

/** Dấu theo người xem; khoản với ngân hàng thì theo người chơi trong khoản đó; giữa hai người khác thì không dấu. */
function signed(e: LogEntry, me: string | null): { text: string; tone: string } {
  if (e.amount === 0) return { text: '', tone: '' }
  const mine = e.from === me || e.to === me
  const sign = e.from === me || !e.to ? '−' : e.to === me || !e.from ? '+' : ''
  return { text: `${sign}${e.amount} CR`, tone: !mine ? '' : sign === '−' ? 'out' : 'in' }
}

/** Nhật ký biến động tiền, dòng mới nhất trên cùng (YC-31). */
export const LogPanel = memo(function LogPanel({ snapshot, me }: { snapshot: GameSnapshot; me: string | null }) {
  return (
    <div className="log">
      <h2>Nhật ký</h2>
      {snapshot.log.length === 0 && <p>Chưa có khoản nào</p>}
      <ol data-testid="log">
        {[...snapshot.log].reverse().map((e) => {
          const { text, tone } = signed(e, me)
          return (
            <li key={e.seq} data-testid="log-row">
              <span>{logText(snapshot, e)}</span>
              <span className={`amount ${tone}`}>{text}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
})
