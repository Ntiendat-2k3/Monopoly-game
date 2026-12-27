import { useState } from 'react'
import { BOARD, DISTRICTS, HOTEL_LEVEL, buildCostOf, houseSaleValue, landSaleValue, levelOf, lotsIn, pledgedTiles, priceOf, rentFactor, saleValue, takeOverPrice, tileAt, type Sale } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { DISTRICT_COLOR, DISTRICT_INK, DISTRICT_NAME, tileColor, tileGroup } from './board/layout'
import { RentSteps, rentAt } from './Decide'
import { cr, levelName, playerName, tileName } from './text'

/** Hình nhà nhỏ đếm số nhà; khách sạn thì năm nhà. */
function Homes({ level }: { level: number }) {
  return Array.from({ length: level }, (_, i) => (
    <svg key={i} aria-hidden="true" width="14" height="14" viewBox="0 0 14 14">
      <path d="M7 1 13 6.5V13H1V6.5Z" fill="#0B8F4A" />
    </svg>
  ))
}

const chevron = (open: boolean) => (
  <svg className="chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d={open ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'} />
  </svg>
)

/** Bảng "Đất của tôi" (YC-84): chỉ để xem. Mỗi khu mình có đất một thẻ, chạm ô thì mở các mức thuê. */
export function LandPanel({ snapshot, me }: { snapshot: GameSnapshot; me: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const { owners, levels } = snapshot
  const isMine = (tile: number) => owners[String(tile)] === me
  const holder = (tile: number) => {
    const owner = owners[String(tile)]
    return owner ? `${playerName(snapshot, owner)} giữ` : `Chưa ai mua, giá ${(priceOf(tile) ?? 0).toLocaleString('vi-VN')}`
  }
  const groups = [
    ...DISTRICTS.map((d) => ({ name: DISTRICT_NAME[d], color: DISTRICT_COLOR[d], ink: DISTRICT_INK[d], tiles: lotsIn(d).map((t) => t.id) })),
    ...(['station', 'utility'] as const).map((kind) => {
      const tiles = BOARD.filter((t) => t.kind === kind)
      return { ...tileGroup(tiles[0]!), tiles: tiles.map((t) => t.id) }
    }),
  ].filter((g) => g.tiles.some(isMine))

  return (
    <div data-testid="land-panel">
      <p className="intro">Muốn xây, bạn phải đi trúng ô của mình. Mỗi lần xây thêm tối đa 2 cấp.</p>
      {groups.length === 0 && <p className="intro">Bạn chưa có ô nào. Đi trúng ô chưa ai mua thì mua được.</p>}
      <div className="lands">
        {groups.map((g) => (
          <section key={g.name}>
            <h3 style={{ background: g.color, color: g.ink }}>
              <span>{g.name}</span>
              <span>
                {g.tiles.filter(isMine).length}/{g.tiles.length} ô
              </span>
            </h3>
            {g.tiles.filter((t) => isMine(t) && BOARD[t]!.kind === 'lot').map((tile) => {
              const level = levelOf(levels, tile)
              return (
                <div key={tile}>
                  <button className="land-row" aria-expanded={open === tile} onClick={() => setOpen(open === tile ? null : tile)} data-testid="land-row">
                    <span className="what">
                      <strong>{tileName(tile)}</strong>
                      <small>
                        <Homes level={level} />
                        <span>{levelName(level)}</span>
                      </small>
                    </span>
                    <span className="pays">
                      <small>Khách trả</small>
                      <b>{rentAt(snapshot, tile, me, level)}</b>
                    </span>
                    {chevron(open === tile)}
                  </button>
                  {open === tile && (
                    <div className="more">
                      <RentSteps snapshot={snapshot} tile={tile} owner={me} />
                      <p>
                        {level >= HOTEL_LEVEL
                          ? 'Đã có khách sạn, không ai mua lại được ô này.'
                          : `Xây thêm mỗi cấp ${cr(buildCostOf(tile))}. Ai muốn mua lại ô này phải trả bạn ${cr(takeOverPrice(tile, level))}. Lên khách sạn thì không ai mua lại được.`}
                      </p>
                    </div>
                  )}
                </div>
              )
            })}
            {g.tiles.some((t) => !isMine(t) || BOARD[t]!.kind !== 'lot') && (
              <ul>
                {g.tiles.filter((t) => !isMine(t) || BOARD[t]!.kind !== 'lot').map((tile) => (
                  <li key={tile} data-testid={isMine(tile) ? 'land-row' : undefined}>
                    <span>{tileName(tile)}</span>
                    <span>{isMine(tile) ? `Khách trả ${rentAt(snapshot, tile, me, 0).replace('điểm tung', 'số xúc xắc')}` : holder(tile)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

/** Chọn chỗ mở hội chợ (YC-76): chạm ô trên bàn hay trong danh sách. */
/** Cưỡi Rồng: chọn ô muốn tới, trong danh sách hay chạm trên bàn (CN-39). */
export function RidePanel({ snapshot, me, tiles, pick, onPick }: { snapshot: GameSnapshot; me: string; tiles: readonly number[]; pick: number; onPick: (tile: number) => void }) {
  const about = (tile: number) => {
    const owner = snapshot.owners[String(tile)]
    if (owner === me) return 'Đất của bạn'
    if (owner) return `Của ${playerName(snapshot, owner)}, thuê ${rentAt(snapshot, tile, owner, levelOf(snapshot.levels, tile))}`
    return priceOf(tile) === null ? tileGroup(tileAt(tile)!).name : `Chưa ai mua, giá ${cr(priceOf(tile)!)}`
  }
  // Ô mua được đứng đầu: thường ai cũng muốn tới đó.
  const free = (tile: number) => Number(priceOf(tile) !== null && !snapshot.owners[String(tile)])
  const sorted = [...tiles].sort((a, b) => free(b) - free(a) || a - b)
  return (
    <section className="card sheet" data-testid="ride-pick">
      <h2>Cưỡi rồng tới đâu?</h2>
      <p className="intro">Chạm ô trên bàn cũng được. Qua Lãnh Lương vẫn nhận lương, tới đất người khác vẫn trả thuê.</p>
      <div className="lands">
        <section role="radiogroup" aria-label="Chọn ô muốn tới">
          {sorted.map((tile) => (
            <button key={tile} className="land-row" role="radio" aria-checked={pick === tile} onClick={() => onPick(tile)} data-testid={`ride-option-${tile}`}>
              <i className="stripe" style={{ background: tileGroup(tileAt(tile)!).color }} />
              <span className="what">
                <strong>{tileName(tile)}</strong>
                <small>
                  <span>{about(tile)}</span>
                </small>
              </span>
              <i className="dot" aria-hidden="true" />
            </button>
          ))}
        </section>
      </div>
    </section>
  )
}

export function FestivalPanel({ snapshot, me, tiles, pick, onPick }: { snapshot: GameSnapshot; me: string; tiles: readonly number[]; pick: number; onPick: (tile: number) => void }) {
  return (
    <section className="card sheet" data-testid="festival-pick">
      <h2>Mở hội chợ ở đâu?</h2>
      <p className="intro">Ô có hội chợ thu thuê gấp đôi, tới khi có người mở hội chợ chỗ khác. Chạm ô trên bàn cũng được.</p>
      <div className="lands">
        <section role="radiogroup" aria-label="Chọn ô mở hội chợ">
          {tiles.map((tile) => {
            const level = levelOf(snapshot.levels, tile)
            const rent = (festival: number) => rentAt({ ...snapshot, festival }, tile, me, level)
            return (
              <button key={tile} className="land-row" role="radio" aria-checked={pick === tile} onClick={() => onPick(tile)} data-testid={`festival-option-${tile}`}>
                <i className="stripe" style={{ background: tileColor(BOARD[tile]!) }} />
                <span className="what">
                  <strong>{tileName(tile)}</strong>
                  <small>
                    <Homes level={level} />
                    <span>{levelName(level)}</span>
                  </small>
                </span>
                <span className="pays">
                  <small>{rent(-1)} thành</small>
                  <b>{rent(tile)}</b>
                </span>
                <i className="dot" aria-hidden="true" />
              </button>
            )
          })}
        </section>
      </div>
    </section>
  )
}

/** Phần đang chọn bán: mã ô → số lần bấm. Bán hết nhà rồi mới tới đất. */
export type Sold = Readonly<Record<number, number>>

export function salesOf(snapshot: GameSnapshot, sold: Sold): Sale[] {
  return Object.entries(sold).map(([id, taps]) => {
    const tile = Number(id)
    const level = levelOf(snapshot.levels, tile)
    return { tile, levels: Math.min(taps, level), land: taps > level }
  })
}
export const raisedBy = (sales: readonly Sale[], round: number) => sales.reduce((sum, s) => sum + saleValue(s, round), 0)

/** Vì sao mắc nợ, một câu. */
function debtReason(s: GameSnapshot): string {
  const { creditor, amount, reason } = s.debt
  const me = s.players[s.debt.debtor]!
  const short = `${cr(amount)} mà chỉ có ${cr(me.credits)}`
  if (reason === 'rent') return `Bạn vào ${levelOf(s.levels, me.position) >= HOTEL_LEVEL ? 'khách sạn ' : ''}${tileName(me.position)} của ${playerName(s, creditor)}, thuê ${short}.`
  if (reason === 'fee') return `Bạn vào ô ${tileName(me.position)}, mất ${short}.`
  if (reason === 'repay') return `Khoản vay ${creditor ? playerName(s, creditor) : 'ngân hàng'} tới hạn, phải trả ${short}.`
  if (reason === 'signal') return `Bạn ra khỏi Đảo Mất Sóng, phải trả ${short}.`
  return `Bạn rút thẻ, phải trả ${short}.`
}

/** Bảng "Thiếu tiền" (YC-84): chọn nhà, đất muốn bán; bấm Trả thì mới bán thật. */
export function DebtPanel({
  snapshot,
  me,
  sold,
  online,
  onSell,
  onBeg,
  onExtend,
  onBorrow,
  onGiveUp,
}: {
  snapshot: GameSnapshot
  me: string
  sold: Sold
  online: boolean
  onSell: (tile: number) => void
  onBeg: () => void
  onExtend: (loan: string) => void
  onBorrow: () => void
  onGiveUp: () => void
}) {
  const { debt, owners, levels } = snapshot
  const lack = Math.max(0, debt.amount - (snapshot.players[me]?.credits ?? 0) - raisedBy(salesOf(snapshot, sold), snapshot.round))
  /** Chịu thua phải bấm hai lần: lỡ tay một cái là mất ván. */
  const [sure, setSure] = useState(false)
  const pledged = pledgedTiles(snapshot.loans)
  const canAsk = online && !snapshot.trade.id
  const human = !!debt.creditor && !snapshot.players[debt.creditor]?.bot
  const extendable = snapshot.loans.some((l) => l.id === debt.loan && !l.extended)
  const tiles = Object.keys(owners).filter((t) => owners[t] === me && !pledged.includes(Number(t))).map(Number).sort((x, y) => x - y)
  return (
    <section className="card sheet" data-testid="debt-panel">
      <h2 data-testid="debt-lack">{lack > 0 ? `Bạn còn thiếu ${cr(lack)}` : `Đủ tiền trả${debt.creditor ? ` ${playerName(snapshot, debt.creditor)}` : ''} rồi`}</h2>
      <p className="intro">{debtReason(snapshot)} {debt.broke ? 'Bán hết cũng không đủ, phải nhờ người khác thôi.' : `Bán nhà hoặc đất cho đủ, ${rentFactor(snapshot.round) > 1 ? 'được đủ giá lúc mua' : 'giá bằng 2/3 lúc mua'}.`}</p>
      <div className="ways">
        {human && debt.reason === 'rent' && (
          <button disabled={!canAsk || debt.begged} onClick={onBeg} data-testid="beg-rent">
            {debt.begged ? 'Đã năn nỉ rồi' : `Năn nỉ ${playerName(snapshot, debt.creditor)}`}
          </button>
        )}
        {human && extendable && (
          <button disabled={!canAsk || debt.begged} onClick={() => onExtend(debt.loan)} data-testid="ask-extend">
            {debt.begged ? 'Đã xin khất rồi' : 'Xin khất 2 vòng'}
          </button>
        )}
        <button disabled={!canAsk} onClick={onBorrow} data-testid="debt-borrow">
          Đi vay
        </button>
        {debt.broke && (
          <button className="give-up" disabled={!canAsk} onClick={() => (sure ? onGiveUp() : setSure(true))} data-testid="give-up">
            {sure ? 'Bấm lần nữa là thua' : 'Chịu thua'}
          </button>
        )}
      </div>
      <ul className="sales">
        {tiles.map((tile) => {
          const level = levelOf(levels, tile)
          const taps = sold[tile] ?? 0
          const left = level - taps
          const kind = BOARD[tile]!.kind
          const value = left > 0 ? houseSaleValue(tile, snapshot.round) : landSaleValue(tile, snapshot.round)
          const act = left > 0 ? (left >= HOTEL_LEVEL ? 'Bán 1 cấp' : 'Bán 1 nhà') : kind === 'lot' ? 'Bán đất' : 'Bán'
          return (
            <li key={tile} data-testid="sale-row">
              <i className="stripe" style={{ background: tileColor(BOARD[tile]!) }} />
              <span>
                <strong>{tileName(tile)}</strong>
                <small>{left < 0 ? 'Sẽ bán' : kind === 'station' ? 'Bến xe' : kind === 'utility' ? 'Công ty' : levelName(left)}</small>
              </span>
              {left >= 0 && (
                <button onClick={() => onSell(tile)} data-testid={`sell-${tile}`}>
                  {act} +{value.toLocaleString('vi-VN')}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      <p className="hint">{debt.broke ? 'Hết giờ mà chưa xoay được thì bạn phá sản, thua ván.' : 'Bấm Trả thì mới bán thật.'}</p>
    </section>
  )
}
