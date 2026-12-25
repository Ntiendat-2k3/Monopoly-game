import { useState } from 'react'
import { BOARD, checkTrade, freeHoldings, investedIn, levelOf, lotsIn, priceOf, suggestTrades, tradeNet, type TradeOffer } from '@benden/rules'
import type { GameSnapshot, TradeSideCommand, TradeSnapshot } from '@benden/protocol'
import { DISTRICT_NAME, tileColor, tileGroup } from './board/layout'
import { characterStyle } from './characters'
import { rentAt } from './Decide'
import { Icon } from './Hud'
import { Figure, Portrait } from './Portrait'
import { PASS_NAME, cr, levelText, netText, playerName, priceNote, tileName } from './text'
import { useSecondsLeft } from './turnClock'

const TRADE_BLOCK: Record<string, string> = {
  'bad-trade': 'Chọn ít nhất một thứ để đổi',
  'not-owner': 'Ô không còn thuộc người đưa',
  'no-card': 'Không còn giữ thẻ đó',
}

const CASH_STEP = 10

/** `prices`: ô → bên kia trả bao nhiêu cho ô đó (CN-34). */
type Side = { tiles: number[]; credits: number; cards: string[]; prices: Record<number, number> }
const EMPTY: Side = { tiles: [], credits: 0, cards: [], prices: {} }
const MAX_PRICE = 99_990
const priced = (tiles: number[], prices: number[]) => Object.fromEntries(tiles.map((t, i) => [t, prices[i] ?? 0]))
const toCommand = (s: Side) => ({ tiles: s.tiles, credits: s.credits, cards: s.cards, prices: s.tiles.map((t) => s.prices[t] ?? 0) })
const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

/**
 * Màn giao dịch (CN-09, CN-25): hai nửa, mỗi nửa một người; chạm ô để đưa vào hay bỏ ra, ô nào cũng có giá riêng (CN-34).
 * Có `counter` là đang trả giá đề nghị đó: người kia cố định, hai bên điền sẵn như đề nghị.
 */
export function Trade({
  snapshot,
  me,
  online,
  portrait,
  counter,
  onPropose,
  onClose,
}: {
  snapshot: GameSnapshot
  me: string
  online: boolean
  portrait: boolean
  counter?: TradeSnapshot
  onPropose: (offer: { to: string; give: TradeSideCommand; get: TradeSideCommand }) => void
  onClose: () => void
}) {
  // Bot không giao dịch thay người vắng (CN-13).
  const others = snapshot.order.filter((id) => id !== me && !snapshot.players[id]?.bot && (!counter || id === counter.from))
  const [to, setTo] = useState(others[0] ?? '')
  // Trả giá thì đổi vai: thứ họ muốn lấy là thứ mình đưa.
  const [give, setGive] = useState<Side>(() => (counter ? { tiles: [...counter.getTiles], credits: counter.getCredits, cards: [...counter.getCards], prices: priced(counter.getTiles, counter.getPrices) } : EMPTY))
  const [get, setGet] = useState<Side>(() => (counter ? { tiles: [...counter.giveTiles], credits: counter.giveCredits, cards: [...counter.giveCards], prices: priced(counter.giveTiles, counter.givePrices) } : EMPTY))
  const seconds = useSecondsLeft(counter?.deadline ?? 0, !!counter)
  const target = others.includes(to) ? to : (others[0] ?? '')
  if (!target) {
    return (
      <div className="trade" data-testid="trade-panel">
        <header>
          <h1>Chưa có ai để đổi</h1>
          <button className="pill" onClick={onClose}>
            Về bàn
          </button>
        </header>
      </div>
    )
  }
  // Ô đang làm tin không đổi được (BR-CN35-03).
  const tradable = freeHoldings({ owners: snapshot.owners, levels: snapshot.levels }, snapshot.loans).owners
  // Đang nợ thì cần tiền, không gợi ý mua thêm lô (BR-CN23-03).
  const suggestions = snapshot.turnStep === 'debt' ? [] : suggestTrades(me, tradable, others, snapshot.levels)
  const offer: TradeOffer = { from: me, to: target, give: toCommand(give), get: toCommand(get) }
  const net = tradeNet(offer)
  const full = (tile: number) => investedIn(tile, levelOf(snapshot.levels, tile))
  const check = checkTrade(
    offer,
    {
      owners: snapshot.owners,
      credits: Object.fromEntries(Object.entries(snapshot.players).map(([id, p]) => [id, p.credits])),
      cards: Object.fromEntries(Object.entries(snapshot.players).map(([id, p]) => [id, p.cards])),
      active: snapshot.order,
    },
  )
  // Khu mình vừa đủ nhờ lần đổi này: lý do chính để gật.
  const after = { ...snapshot.owners, ...Object.fromEntries([...give.tiles.map((t) => [t, target]), ...get.tiles.map((t) => [t, me])]) }
  const gained = [...new Set(get.tiles.flatMap((t) => (BOARD[t]?.kind === 'lot' ? [BOARD[t].district] : [])))].filter((d) => lotsIn(d).every((x) => after[String(x.id)] === me))

  // Ô mới về tay có khách trả nhiều nhất: cho thấy đổi xong được gì.
  const income = get.tiles
    .filter((t) => BOARD[t]?.kind === 'lot')
    .map((tile) => ({ tile, text: rentAt({ ...snapshot, owners: after }, tile, me, levelOf(snapshot.levels, tile)) }))
    .sort((a, b) => parseInt(b.text.replace(/\D/g, ''), 10) - parseInt(a.text.replace(/\D/g, ''), 10))[0]
  const moved = [...give.tiles, ...get.tiles].some((t) => levelOf(snapshot.levels, t) > 0)

  const half = (owner: string, side: Side, set: (s: Side) => void, kind: 'give' | 'get') => {
    const p = snapshot.players[owner]!
    const style = characterStyle(p.character)
    const tiles = Object.keys(tradable).filter((t) => tradable[t] === owner).map(Number).sort((x, y) => x - y)
    const change = kind === 'give' ? -net : net
    const after = p.credits + change
    const setPrice = (tile: number, n: number) => set({ ...side, prices: { ...side.prices, [tile]: Math.min(MAX_PRICE, Math.max(0, Math.floor(n) || 0)) } })
    const cash = (n: number) => set({ ...side, credits: Math.min(p.credits, Math.max(0, Math.floor(n) || 0)) })
    return (
      <section className={`half ${kind}`} style={{ background: style.back, color: style.ink }}>
        <Figure character={p.character} mood={kind === 'give' && check.ok ? 'collect' : 'idle'} />
        <div className="who">
          <h2>{kind === 'give' ? 'Bạn đưa' : `${p.name} đưa`}</h2>
          <p>{change < 0 ? (after < 0 ? `thiếu ${cr(-after)}` : `còn ${portrait ? 'lại ' : ''}${cr(after)}`) : change > 0 ? `sẽ có ${cr(after)}` : `đang có ${cr(p.credits)}`}</p>
        </div>
        <div className="things">
          {tiles.map((tile) => {
            const lot = BOARD[tile]!
            const level = levelOf(snapshot.levels, tile)
            const houses = levelText(level)
            const land = priceOf(tile) ?? 0
            const built = full(tile) - land
            const on = side.tiles.includes(tile)
            const price = side.prices[tile] ?? 0
            return (
              <div key={tile} className={on ? 'row on' : 'row'}>
                <label className="thing">
                  <input type="checkbox" checked={on} onChange={() => set({ ...side, tiles: flip(side.tiles, tile), prices: { ...side.prices, [tile]: full(tile) } })} data-testid={`trade-${kind}`} value={tile} />
                  <i style={{ background: tileColor(lot) }} />
                  <span>
                    <strong>
                      {lot.name}
                      {!portrait && houses && `, ${houses}`}
                    </strong>
                    {on ? (
                      <small data-testid={`price-note-${tile}`}>{priceNote(price, full(tile))}</small>
                    ) : (
                      <small>{portrait ? `${houses ? `${houses}, ` : ''}${cr(land + built)}` : tileGroup(lot).name}</small>
                    )}
                  </span>
                  {!portrait && !on && <b>{built > 0 ? `${land.toLocaleString('vi-VN')} + ${cr(built)}` : cr(land)}</b>}
                </label>
                {on && (
                  <div className="price">
                    <button aria-label={`Bớt giá ${lot.name}`} disabled={price <= 0} onClick={() => setPrice(tile, price - CASH_STEP)} data-testid={`price-down-${tile}`}>
                      −
                    </button>
                    <input type="number" inputMode="numeric" aria-label={`Giá ${lot.name}`} min={0} step={CASH_STEP} value={price} onFocus={(e) => e.target.select()} onChange={(e) => setPrice(tile, Number(e.target.value))} data-testid={`price-${tile}`} />
                    <button aria-label={`Thêm giá ${lot.name}`} disabled={price >= MAX_PRICE} onClick={() => setPrice(tile, price + CASH_STEP)} data-testid={`price-up-${tile}`}>
                      +
                    </button>
                  </div>
                )}
              </div>
            )
          })}
          {p.cards.map((card) => (
            <label key={card} className="thing">
              <input type="checkbox" checked={side.cards.includes(card)} onChange={() => set({ ...side, cards: flip(side.cards, card) })} data-testid={`trade-${kind}-card`} />
              <i style={{ background: '#D9DDF7' }} />
              <span>
                <strong>{PASS_NAME}</strong>
                <small>Rời Đảo Mất Sóng</small>
              </span>
            </label>
          ))}
          <div className={side.credits > 0 ? 'thing cash on' : 'thing cash'}>
            <button aria-label="Bớt tiền" disabled={side.credits <= 0} onClick={() => cash(side.credits - CASH_STEP)}>
              −
            </button>
            <label>
              <small>{side.tiles.length > 0 ? 'Thêm tiền mặt' : 'Tiền mặt'}</small>
              <input type="number" inputMode="numeric" min={0} step={CASH_STEP} value={side.credits} onFocus={(e) => e.target.select()} onChange={(e) => cash(Number(e.target.value))} data-testid={`trade-${kind}-credits`} />
            </label>
            <button aria-label="Thêm tiền" disabled={side.credits >= p.credits} onClick={() => cash(side.credits + CASH_STEP)}>
              +
            </button>
          </div>
        </div>
      </section>
    )
  }

  const hint = suggestions.find((x) => x.offer.to === target) ?? suggestions[0]
  const untouched = !give.tiles.length && !get.tiles.length && !give.credits && !get.credits
  return (
    <div className="trade" data-testid="trade-panel">
      <header>
        <h1>
          {counter ? 'Trả giá với' : 'Đổi với'} <span>{playerName(snapshot, target)}</span>
        </h1>
        {others.length > 1 && (
          <div className="partners">
            {others.map((id) => (
              <button
                key={id}
                aria-pressed={id === target}
                aria-label={`Đổi với ${playerName(snapshot, id)}`}
                onClick={() => {
                  setTo(id)
                  setGet(EMPTY)
                }}
              >
                <Portrait character={snapshot.players[id]!.character} size={42} />
              </button>
            ))}
          </div>
        )}
        <button className="pill" onClick={onClose} data-testid="close-trade">
          {portrait ? 'Về bàn' : 'Về bàn chơi'}
        </button>
      </header>
      <div className="halves">
        {half(target, get, setGet, 'get')}
        <span className="swap" aria-hidden="true">
          <Icon name="trade" size={28} />
        </span>
        {half(me, give, setGive, 'give')}
      </div>
      <div className="deal">
        {untouched && hint ? (
          <div className="hint" data-testid="trade-suggestion">
            <p>
              Để đủ {DISTRICT_NAME[hint.district]}: lấy {hint.offer.get.tiles.map(tileName).join(', ')} của {playerName(snapshot, hint.offer.to)}, đưa{' '}
              {[...hint.offer.give.tiles.map(tileName), ...(hint.offer.give.credits ? [cr(hint.offer.give.credits)] : [])].join(', ') || 'không gì'}
              {hint.offer.get.credits ? `, nhận thêm ${cr(hint.offer.get.credits)}` : ''}
            </p>
            <button
              className="pill"
              data-testid="fill-trade"
              onClick={() => {
                setTo(hint.offer.to)
                // Gợi ý tính cả gói: ô để nguyên giá, phần trả thêm (hay bớt) nằm ở tiền mặt.
                const fill = (tiles: number[], credits: number): Side => ({ ...EMPTY, tiles, credits, prices: Object.fromEntries(tiles.map((t) => [t, full(t)])) })
                const worth = (tiles: number[]) => tiles.reduce((n, t) => n + full(t), 0)
                const { give: mine, get: theirs } = hint.offer
                const extra = mine.credits - theirs.credits - (worth(theirs.tiles) - worth(mine.tiles))
                setGive(fill(mine.tiles, Math.max(extra, 0)))
                setGet(fill(theirs.tiles, Math.max(-extra, 0)))
              }}
            >
              Điền sẵn
            </button>
          </div>
        ) : (
          <p>
            {!untouched && (
              <strong data-testid="trade-net">
                {netText(snapshot, me, offer)}
                {!check.ok && check.reason === 'not-enough-credits' && `, mà ${net > 0 ? 'bạn' : playerName(snapshot, target)} không đủ`}.{' '}
              </strong>
            )}
            {!check.ok
              ? (check.reason === 'not-enough-credits' ? 'Bớt giá hay đổi thêm gì đó xem.' : (TRADE_BLOCK[check.reason] ?? 'Không gửi được'))
              : gained.length > 0
                ? `${moved ? 'Nhà đi theo đất. ' : ''}Đổi xong bạn đủ ${gained.map((d) => DISTRICT_NAME[d]).join(', ')}, đất trống thu gấp đôi.`
                : income
                  ? `Nhà đi theo đất. Đổi xong, khách ghé ${tileName(income.tile)} trả bạn ${income.text}.`
                  : `${moved ? 'Nhà đi theo đất. ' : ''}Gửi đi, người kia có 30 giây để gật, lắc hay trả giá.`}
          </p>
        )}
        <button
          className="primary"
          disabled={!online || !check.ok}
          onClick={() => {
            onPropose({ to: target, give: offer.give, get: offer.get })
            onClose()
          }}
          data-testid="propose-trade"
        >
          {counter ? `Gửi giá mới (${seconds})` : 'Gửi đề nghị'}
        </button>
      </div>
    </div>
  )
}
