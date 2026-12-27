import { useState } from 'react'
import { BANK_RATE, BANK_TERM, EXTRA_ROUNDS, LOAN_RATES, LOAN_STEP, LOAN_TERMS, TRADE_COUNTERS, bankCap, bankLimit, checkLoan, loanTotal, loansDueSoon, pledgedTiles } from '@benden/rules'
import type { GameSnapshot, LoanSnapshot, LoanTermsCommand, RentMercy, TradeSnapshot } from '@benden/protocol'
import { Portrait } from './Portrait'
import { cr, playerName, tileName } from './text'
import { useSecondsLeft } from './turnClock'

const lenderName = (s: GameSnapshot, me: string | null, id: string) => (id === '' ? 'ngân hàng' : id === me ? 'bạn' : playerName(s, id))
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** "hạn vòng 12, còn 3 vòng"; tới vòng hẹn thì trả ngay đầu lượt. */
const dueText = (s: GameSnapshot, l: LoanSnapshot) => (l.due <= s.round ? `tới hạn, trừ đầu lượt sau` : `trả ở vòng ${l.due}, còn ${l.due - s.round} vòng`)

/** Nhắc trước một vòng: khoản nào sắp tới hạn, trong ví còn thiếu bao nhiêu (YC-172). Bấm vào thì mở bảng Vay nợ. */
export function DueNote({ snapshot, me, onOpen }: { snapshot: GameSnapshot; me: string; onOpen: () => void }) {
  const loans = loansDueSoon(me, snapshot.round, snapshot.loans)
  const [first] = loans
  if (!first) return null
  const total = loans.reduce((sum, l) => sum + l.amount, 0)
  const lack = total - (snapshot.players[me]?.credits ?? 0)
  const to = loans.every((l) => l.lender === first.lender) ? lenderName(snapshot, me, first.lender) : 'nợ'
  return (
    <button className="due" onClick={onOpen} data-testid="due-note">
      {first.due <= snapshot.round ? 'Lượt tới' : 'Vòng sau'} trả {to} {cr(total)}
      {lack > 0 && <span>, thiếu {cr(lack)}</span>}
    </button>
  )
}

/** Bảng Vay nợ (CN-35): sổ nợ cả bàn cùng thấy, và chỗ hỏi vay khi tới lượt mình. */
export function LoanPanel({
  snapshot,
  me,
  online,
  canAsk,
  onAsk,
  onRepay,
  onExtend,
}: {
  snapshot: GameSnapshot
  me: string
  online: boolean
  /** Tới lượt mình, không có đề nghị nào đang chờ */
  canAsk: boolean
  onAsk: (to: string, terms: LoanTermsCommand) => void
  onRepay: (id: string) => void
  onExtend: (id: string) => void
}) {
  const credits = snapshot.players[me]?.credits ?? 0
  // Đã có sổ nợ thì phần hỏi vay thu lại, kẻo nút gửi bị đẩy ra ngoài bảng.
  const [asking, setAsking] = useState(snapshot.loans.length === 0 || snapshot.turnStep === 'debt')
  const loans = [...snapshot.loans].sort((a, b) => Number(b.borrower === me) - Number(a.borrower === me) || a.due - b.due)
  return (
    <div data-testid="loan-panel">
      {loans.length === 0 && <p className="intro">Chưa ai nợ ai. Kẹt tiền thì hỏi vay ở dưới.</p>}
      {loans.length > 0 && !(asking && canAsk) && (
        <ul className="debts">
          {loans.map((l) => (
            <li key={l.id} data-testid="loan-row">
              <span>
                <strong>
                  {l.borrower === me ? 'Bạn' : playerName(snapshot, l.borrower)} nợ {lenderName(snapshot, me, l.lender)} {cr(l.amount)}
                </strong>
                <small>
                  {upper(dueText(snapshot, l))}
                  {l.tile >= 0 && `, làm tin ${tileName(l.tile)}`}
                  {l.extended && ', đã khất'}
                </small>
              </span>
              {l.borrower === me && (
                <span className="acts">
                  {l.lender !== '' && !l.extended && (
                    <button disabled={!online || !canAsk} onClick={() => onExtend(l.id)} data-testid="ask-extend">
                      Xin khất
                    </button>
                  )}
                  <button disabled={!online || !canAsk || credits < l.amount || snapshot.turnStep === 'debt'} onClick={() => onRepay(l.id)} data-testid="repay-loan">
                    Trả luôn
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {!canAsk ? (
        <p className="intro">Tới lượt bạn thì hỏi vay được.</p>
      ) : asking ? (
        <LoanForm snapshot={snapshot} me={me} online={online} onSend={onAsk} />
      ) : (
        <button className="more-loan" onClick={() => setAsking(true)} data-testid="more-loan">
          Vay thêm
        </button>
      )}
    </div>
  )
}

/** Điền số tiền, lãi, hạn, ô làm tin. Có `counter` là đang ra giá lại cho đề nghị đó. */
export function LoanForm({ snapshot, me, online, counter, onSend }: { snapshot: GameSnapshot; me: string; online: boolean; counter?: TradeSnapshot; onSend: (to: string, terms: LoanTermsCommand) => void }) {
  const friends = snapshot.order.filter((id) => id !== me && !snapshot.players[id]?.bot)
  const borrower = counter?.borrower ?? me
  const limit = bankLimit(borrower, { owners: snapshot.owners, levels: snapshot.levels }, snapshot.loans, snapshot.round)
  // Đang thiếu tiền thì điền sẵn đúng phần thiếu.
  const lack = snapshot.debt.debtor === me ? Math.max(0, snapshot.debt.amount - (snapshot.players[me]?.credits ?? 0)) : 0
  const [to, setTo] = useState(counter?.from ?? friends[0] ?? '')
  const [amount, setAmount] = useState(counter?.amount ?? (Math.ceil(lack / LOAN_STEP) * LOAN_STEP || 200))
  const [rate, setRate] = useState<number>(counter?.rate ?? 20)
  const [term, setTerm] = useState<number>(counter?.term ?? 5)
  const [tile, setTile] = useState(counter?.tile ?? -1)

  const seconds = useSecondsLeft(counter?.deadline ?? 0, !!counter)
  const bank = to === ''
  const lender = counter ? (borrower === me ? counter.from : me) : to
  const terms: LoanTermsCommand = bank ? { amount, rate: BANK_RATE, term: BANK_TERM, tile: -1 } : { amount, rate, term, tile }
  const check = checkLoan({ ...terms, lender, borrower }, { holdings: { owners: snapshot.owners, levels: snapshot.levels }, loans: snapshot.loans, lenderCredits: snapshot.players[lender]?.credits ?? 0, active: snapshot.order, round: snapshot.round })
  const set = (n: number) => setAmount(Math.min(99_990, Math.max(0, Math.floor(n) || 0)))
  const pledged = pledgedTiles(snapshot.loans)
  const tiles = Object.keys(snapshot.owners).filter((t) => snapshot.owners[t] === borrower && !pledged.includes(Number(t))).map(Number).sort((x, y) => x - y)
  const total = loanTotal(terms.amount, terms.rate)
  const why = {
    'bad-loan': `Số tiền phải chia hết cho ${LOAN_STEP}, ít nhất ${LOAN_STEP}.`,
    'not-owner': 'Ô làm tin không còn thuộc người vay.',
    'tile-pledged': 'Ô này đang làm tin cho khoản khác.',
    'not-enough-credits': `${lender === me ? 'Bạn' : playerName(snapshot, lender)} chỉ có ${cr(snapshot.players[lender]?.credits ?? 0)}.`,
    'bank-limit': snapshot.loans.some((l) => l.borrower === borrower && l.lender === '')
      ? 'Bạn đang nợ ngân hàng rồi, trả xong mới vay tiếp.'
      : limit > 0
        ? `Ngân hàng cho bạn vay tối đa ${cr(limit)}${limit === bankCap(snapshot.round) ? ' ở vòng này' : ', bằng nửa giá trị nhà đất'}.`
        : 'Chưa có nhà đất thì ngân hàng chưa cho vay.',
  }
  return (
    <div className="loan-form" data-testid="loan-form">
      {!counter && (
        <div className="choices" role="radiogroup" aria-label="Vay của ai">
          {friends.map((id) => (
            <button key={id} role="radio" aria-checked={to === id} onClick={() => setTo(id)} data-testid={`lender-${snapshot.players[id]!.name}`}>
              <Portrait character={snapshot.players[id]!.character} size={28} />
              {playerName(snapshot, id)}
            </button>
          ))}
          <button role="radio" aria-checked={bank} onClick={() => setTo('')} data-testid="lender-bank">
            Ngân hàng
          </button>
        </div>
      )}
      <div className="amount">
        <button aria-label="Bớt" disabled={amount <= LOAN_STEP} onClick={() => set(amount - LOAN_STEP)}>
          −
        </button>
        <label>
          <small>Vay</small>
          <input type="number" inputMode="numeric" min={LOAN_STEP} step={LOAN_STEP} value={amount} onFocus={(e) => e.target.select()} onChange={(e) => set(Number(e.target.value))} data-testid="loan-amount" />
          CR
        </label>
        <button aria-label="Thêm" onClick={() => set(amount + LOAN_STEP)}>
          +
        </button>
      </div>
      {bank ? (
        <p className="intro">
          Ngân hàng tính lãi {BANK_RATE}%, trả sau {BANK_TERM} vòng, không khất được.
        </p>
      ) : (
        <>
          <Pick label="Lãi" values={LOAN_RATES} value={rate} show={(n) => (n ? `${n}%` : 'Không')} onPick={setRate} id="rate" />
          <Pick label="Trả sau" values={LOAN_TERMS} value={term} show={(n) => `${n} vòng`} onPick={setTerm} id="term" />
          <label className="pledge">
            <span>Làm tin</span>
            <select value={tile} onChange={(e) => setTile(Number(e.target.value))} data-testid="loan-tile">
              <option value={-1}>Không có</option>
              {tiles.map((t) => (
                <option key={t} value={t}>
                  {tileName(t)}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <p className={check.ok ? 'sum-up' : 'sum-up warn'} data-testid="loan-sum">
        {check.ok
          ? `Vòng ${snapshot.round + terms.term} ${borrower === me ? 'bạn trả' : `${playerName(snapshot, borrower)} trả`} ${cr(total)}.${terms.tile >= 0 ? ` Không trả nổi thì ${tileName(terms.tile)} về ${lender === me ? 'bạn' : playerName(snapshot, lender)}.` : ''}`
          : why[check.reason]}
      </p>
      <button className="primary" disabled={!online || !check.ok} onClick={() => onSend(to, terms)} data-testid="send-loan">
        {counter ? `Gửi điều kiện mới (${seconds})` : bank ? `Vay ${cr(amount)}` : `Hỏi vay ${playerName(snapshot, to)}`}
      </button>
    </div>
  )
}

function Pick({ label, values, value, show, onPick, id }: { label: string; values: readonly number[]; value: number; show: (n: number) => string; onPick: (n: number) => void; id: string }) {
  return (
    <div className="pick-row" role="radiogroup" aria-label={label}>
      <span>{label}</span>
      {values.map((n) => (
        <button key={n} role="radio" aria-checked={n === value} onClick={() => onPick(n)} data-testid={`${id}-${n}`}>
          {show(n)}
        </button>
      ))}
    </div>
  )
}

/** Lời hỏi vay, xin khất, năn nỉ đang chờ: ai cũng thấy, chỉ người được hỏi bấm trả lời. */
export function RequestNotice({
  snapshot,
  me,
  online,
  onAccept,
  onCounter,
  onDecline,
  onCancel,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onAccept: (id: string, how?: RentMercy) => void
  onCounter: (id: string) => void
  onDecline: (id: string) => void
  onCancel: (id: string) => void
}) {
  const t = snapshot.trade
  const seconds = useSecondsLeft(t.deadline, true)
  const from = playerName(snapshot, t.from)
  const to = t.to === me ? 'bạn' : playerName(snapshot, t.to)
  const lending = t.borrower !== me
  const pledge = t.tile >= 0 ? ` Làm tin: ${tileName(t.tile)}.` : ''
  const say = {
    loan: t.counters > 0 ? `${from} ra điều kiện với ${to}: ` : `${from} hỏi vay ${to}: `,
    extend: `${from} xin ${to} khất ${cr(t.amount)} thêm ${EXTRA_ROUNDS} vòng.`,
    rent: `${from} năn nỉ ${to}: không đủ trả ${cr(t.amount)} tiền thuê.`,
    '': '',
  }[t.kind]
  const yes = (label: string, how?: RentMercy) => (
    <button className="primary" disabled={!online} onClick={() => onAccept(t.id, how)} data-testid={how ? `mercy-${how}` : 'accept-trade'}>
      {label}
    </button>
  )
  const no = (label: string) => (
    <button disabled={!online} onClick={() => onDecline(t.id)} data-testid="decline-trade">
      {label}
    </button>
  )
  return (
    <div className="notice">
      <p data-testid="trade-offer">
        {say}
        {t.kind === 'loan' && `${cr(t.amount)}, ${t.rate ? `lãi ${t.rate}%` : 'không lãi'}, trả sau ${t.term} vòng.${pledge}`} Còn {seconds} giây.
      </p>
      {t.kind === 'loan' && (
        <p className="net" data-testid="offer-net">
          {t.borrower === me ? 'Bạn' : playerName(snapshot, t.borrower)} sẽ trả {cr(loanTotal(t.amount, t.rate))}
        </p>
      )}
      {me === t.to && t.kind === 'rent' && (
        <>
          <div className="pair">
            {yes(`Lấy nửa, ${cr(Math.ceil(t.amount / 2))}`, 'half')}
            {yes('Cho ghi nợ', 'owe')}
          </div>
          {no('Đòi đủ')}
        </>
      )}
      {me === t.to && t.kind === 'extend' && (
        <div className="pair">
          {yes('Cho khất')}
          {no('Không')}
        </div>
      )}
      {me === t.to && t.kind === 'loan' && (
        <>
          {yes(lending ? 'Cho vay' : 'Vay luôn')}
          <div className="pair">
            {t.counters < TRADE_COUNTERS && (
              <button disabled={!online} onClick={() => onCounter(t.id)} data-testid="counter-trade">
                Ra điều kiện
              </button>
            )}
            {no('Từ chối')}
          </div>
        </>
      )}
      {me === t.from && (
        <button disabled={!online} onClick={() => onCancel(t.id)} data-testid="cancel-trade">
          Thôi, không hỏi nữa
        </button>
      )}
    </div>
  )
}
