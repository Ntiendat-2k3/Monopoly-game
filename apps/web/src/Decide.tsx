import { BOARD, HOTEL_LEVEL, MAX_BUILD_PER_VISIT, STATION_RENT, buildCostOf, investedIn, levelOf, priceOf, rentFactor, rentOf, takeOverPrice, tileAt } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { tileGroup } from './board/layout'
import { cr, levelName, levelText, playerName, tileName } from './text'

/** Một cách làm trong thẻ mua, xây, mua lại. */
export type Choice = { label: string; cost: number; rent: string; act: string }
export type Decision = {
  kind: 'buy' | 'build' | 'takeover'
  /** Việc mới thì khoá mới: lựa chọn quay về mặc định */
  key: string
  tile: number
  state: string
  note: string
  hint: string
  skip: string
  choices: Choice[]
}

/** Khách ghé ô này trả bao nhiêu nếu nó là của `owner` ở cấp `level`. */
export function rentAt(s: GameSnapshot, tile: number, owner: string, level: number): string {
  const seen = { tile, owners: { ...s.owners, [tile]: owner }, levels: { ...s.levels, [tile]: level }, round: s.round, festival: s.festival }
  // Công ty thu theo điểm tung: tính với đúng 1 điểm là ra số lần.
  if (BOARD[tile]?.kind === 'utility') return `${times(rentOf({ ...seen, diceTotal: 2 })!.rent / 2)} × điểm tung`
  return cr(rentOf(seen)!.rent)
}
const times = (n: number) => n.toLocaleString('vi-VN')

/** Việc người tới lượt đang phải quyết định ở ô đang đứng; null là không có. */
export function decisionOf(s: GameSnapshot, me: string): Decision | null {
  const mine = s.players[me]
  if (s.phase !== 'playing' || s.turn !== me || !mine) return null
  const tile = mine.position
  const lot = BOARD[tile]
  const key = `${s.turnStep}-${tile}-${s.round}-${s.log[s.log.length - 1]?.seq ?? 0}`
  const level = levelOf(s.levels, tile)
  const rent = (n: number) => rentAt(s, tile, me, n)
  switch (s.turnStep) {
    case 'buy': {
      const price = priceOf(tile) ?? 0
      const base = { kind: 'buy', key, tile, state: 'Chưa ai mua', note: '', skip: 'Bỏ qua' } as const
      if (lot?.kind === 'lot')
        return {
          ...base,
          hint: `Mỗi lần ghé lại ô này, bạn xây thêm được tối đa ${MAX_BUILD_PER_VISIT} cấp.`,
          choices: [
            { label: 'Chỉ mua đất', cost: price, rent: rent(0), act: 'Mua đất' },
            { label: 'Mua, xây 1 nhà', cost: price + buildCostOf(tile), rent: rent(1), act: 'Mua và xây' },
          ],
        }
      const factor = rentFactor(s.round)
      return lot?.kind === 'station'
        ? {
            ...base,
            hint: `Có 1, 2, 3, 4 bến thì khách trả ${STATION_RENT.slice(1).map((r) => times(Math.ceil(r * factor))).join(', ')} CR mỗi lần ghé.`,
            choices: [{ label: 'Mua bến xe', cost: price, rent: rent(0), act: 'Mua' }],
          }
        : {
            ...base,
            hint: 'Có 1 công ty thì khách trả 4 lần điểm tung, có cả hai thì 10 lần.',
            choices: [{ label: 'Mua công ty', cost: price, rent: rent(0), act: 'Mua' }],
          }
    }
    case 'build':
      return {
        kind: 'build',
        key,
        tile,
        state: level > 0 ? `Đất của bạn, ${levelText(level)}` : 'Đất của bạn',
        note: '',
        hint: `Hiện khách trả ${rent(level)}. Có khách sạn thì không ai mua lại được ô này nữa.`,
        skip: 'Để sau',
        choices: Array.from({ length: Math.min(MAX_BUILD_PER_VISIT, HOTEL_LEVEL - level) }, (_, i) => ({
          label: level + i + 1 >= HOTEL_LEVEL ? 'Lên khách sạn' : `Thêm ${i + 1} nhà`,
          cost: buildCostOf(tile) * (i + 1),
          rent: rent(level + i + 1),
          act: 'Xây thêm',
        })),
      }
    case 'takeover': {
      const owner = playerName(s, s.owners[String(tile)] ?? '')
      const land = priceOf(tile) ?? 0
      const houses = investedIn(tile, level) - land
      return {
        kind: 'takeover',
        key,
        tile,
        state: level > 0 ? `Của ${owner}, ${levelText(level)}` : `Của ${owner}`,
        note: `Bạn vừa trả ${owner} ${cr(s.lastRent.paid)} tiền thuê. Muốn mua lại ô này không?`,
        hint: `Giá gấp đôi tiền ${owner} đã bỏ ra: ${houses > 0 ? `(đất ${times(land)} + ${levelText(level)} ${times(houses)}) × 2` : `đất ${times(land)} × 2`}. ${owner} không từ chối được.`,
        skip: 'Thôi',
        choices: [
          {
            label: level === 0 ? 'Mua lại ô đất' : level === 1 ? 'Mua lại, giữ 1 nhà' : `Mua lại, giữ cả ${level} nhà`,
            cost: takeOverPrice(tile, level),
            rent: rent(level),
            act: 'Mua lại',
          },
        ],
      }
    }
    default:
      return null
  }
}

/** Đầu thẻ của một ô: nhóm, tên, tình trạng. */
export function TileHead({ tile, state }: { tile: number; state: string }) {
  const { name, color, ink } = tileGroup(tileAt(tile)!)
  return (
    <header className="tile-head" style={{ background: color, color: ink }}>
      <div>
        <span>{name}</span>
        <h2>{tileName(tile)}</h2>
      </div>
      <span>{state}</span>
    </header>
  )
}

/** Sáu mức thuê của một ô đất, mức đang có nổi bật. */
export function RentSteps({ snapshot, tile, owner }: { snapshot: GameSnapshot; tile: number; owner: string }) {
  const now = levelOf(snapshot.levels, tile)
  return (
    <dl className="steps">
      {[0, 1, 2, 3, 4, 5].map((level) => (
        <div key={level} className={level === now && snapshot.owners[String(tile)] ? 'on' : undefined}>
          <dt>{levelName(level)}</dt>
          <dd>{rentAt(snapshot, tile, owner, level).replace(/\s?CR$/, '')}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Thẻ mua, xây, mua lại: chọn một cách rồi bấm nút chính (YC-85). */
export function DecisionCard({ decision, pick, credits, onPick }: { decision: Decision; pick: number; credits: number; onPick: (i: number) => void }) {
  const { choices } = decision
  return (
    <div className="card decide" data-testid={decision.kind === 'buy' ? 'offer' : `${decision.kind}-card`}>
      <TileHead tile={decision.tile} state={decision.state} />
      <div className="body">
        {decision.note && <p className="note">{decision.note}</p>}
        <div className="choices" role="radiogroup" aria-label="Chọn cách làm">
          {choices.map((c, i) => (
            <button key={c.label} role="radio" aria-checked={i === pick} disabled={c.cost > credits} onClick={() => onPick(i)} data-testid={`choice-${i}`}>
              <span className="label">
                {c.label}
                {choices.length > 1 && <i aria-hidden="true" />}
              </span>
              <strong>{cr(c.cost)}</strong>
              <small>Khách ghé trả bạn</small>
              <b>{c.rent}</b>
            </button>
          ))}
        </div>
        <p className="hint">{decision.hint}</p>
      </div>
    </div>
  )
}
