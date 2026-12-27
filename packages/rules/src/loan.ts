import { priceOf } from './board'
import { levelOf } from './build'
import type { Holdings } from './debt'
import { rentFactor } from './rent'
import { investedIn } from './takeover'

/** Lãi và hạn cho vay giữa người chơi (BR-CN35-01). */
export const LOAN_RATES = [0, 10, 20, 50] as const
export const LOAN_TERMS = [3, 5, 8] as const
/** Số tiền vay là bội của số này. */
export const LOAN_STEP = 10
/** Ngân hàng: lãi, hạn, trần lúc tiền thuê chưa tăng (BR-CN35-02). */
export const BANK_RATE = 20
export const BANK_TERM = 5
export const BANK_CAP = 500
/** Khất một lần, thêm chừng này vòng (BR-CN35-05). */
export const EXTRA_ROUNDS = 2
/** Tiền thuê cho ghi nợ: không lãi, chừng này vòng (BR-CN35-06). */
export const OWED_RENT_TERM = 5

/** Khoản đang nợ: `lender` rỗng là ngân hàng, `amount` là số phải trả cả lãi, `due` là vòng tới hạn, `tile` -1 là không có ô làm tin. */
export type Loan = { id: string; lender: string; borrower: string; amount: number; due: number; tile: number; extended: boolean }
/** Điều kiện của một lần vay. */
export type LoanTerms = { amount: number; rate: number; term: number; tile: number }

/** Gốc cộng lãi, làm tròn lên (BR-CN35-01). */
export function loanTotal(amount: number, rate: number): number {
  return Math.ceil((amount * (100 + rate)) / 100)
}

/** Các ô đang làm tin: không bán, không đổi được tới khi trả xong (BR-CN35-03). */
export function pledgedTiles(loans: readonly Pick<Loan, 'tile'>[]): number[] {
  return loans.filter((l) => l.tile >= 0).map((l) => l.tile)
}

/** Nhà đất trừ các ô đang làm tin: phần còn bán được. */
export function freeHoldings(h: Holdings, loans: readonly Pick<Loan, 'tile'>[]): Holdings {
  const owners = { ...h.owners }
  for (const tile of pledgedTiles(loans)) delete owners[String(tile)]
  return { owners, levels: h.levels }
}

/** Trần ngân hàng ở vòng `round`: tăng theo tiền thuê, 500, 1.000, 1.500 rồi 2.500 (YC-170). */
export function bankCap(round: number): number {
  return BANK_CAP * rentFactor(round)
}

/** Ngân hàng cho vay tối đa bao nhiêu: nửa giá trị nhà đất không làm tin, trần `bankCap`; đang nợ ngân hàng thì 0. */
export function bankLimit(player: string, h: Holdings, loans: readonly Loan[], round: number): number {
  if (loans.some((l) => l.borrower === player && l.lender === '')) return 0
  const free = freeHoldings(h, loans)
  const worth = Object.keys(free.owners).reduce((sum, t) => (free.owners[t] === player ? sum + investedIn(Number(t), levelOf(h.levels, Number(t))) : sum), 0)
  return Math.min(bankCap(round), Math.floor(worth / 2 / LOAN_STEP) * LOAN_STEP)
}

type LoanRefusal = 'bad-loan' | 'not-owner' | 'tile-pledged' | 'not-enough-credits' | 'bank-limit'

/** Kiểm một lần vay (BR-CN35-01, -02); `lender` rỗng là ngân hàng, lãi và hạn phải đúng mức cố định. */
export function checkLoan(
  t: LoanTerms & { lender: string; borrower: string },
  s: { holdings: Holdings; loans: readonly Loan[]; lenderCredits: number; active: readonly string[]; round: number },
): { ok: true } | { ok: false; reason: LoanRefusal } {
  const no = (reason: LoanRefusal) => ({ ok: false as const, reason })
  if (!Number.isInteger(t.amount) || t.amount < LOAN_STEP || t.amount % LOAN_STEP !== 0 || t.lender === t.borrower) return no('bad-loan')
  if (t.lender === '') {
    if (t.rate !== BANK_RATE || t.term !== BANK_TERM || t.tile !== -1) return no('bad-loan')
    return t.amount > bankLimit(t.borrower, s.holdings, s.loans, s.round) ? no('bank-limit') : { ok: true }
  }
  if (!s.active.includes(t.lender) || !(LOAN_RATES as readonly number[]).includes(t.rate) || !(LOAN_TERMS as readonly number[]).includes(t.term)) return no('bad-loan')
  if (t.tile !== -1) {
    if (priceOf(t.tile) === null || s.holdings.owners[String(t.tile)] !== t.borrower) return no('not-owner')
    if (pledgedTiles(s.loans).includes(t.tile)) return no('tile-pledged')
  }
  return s.lenderCredits < t.amount ? no('not-enough-credits') : { ok: true }
}

/** Khoản tới hạn sớm nhất của người này, xét ở đầu lượt họ (BR-CN35-04). */
export function dueLoan(player: string, round: number, loans: readonly Loan[]): Loan | undefined {
  return loans.filter((l) => l.borrower === player && l.due <= round).sort((a, b) => a.due - b.due)[0]
}

/** Khoản phải trả ở lượt tới của người này, để nhắc trước một vòng (YC-172). */
export function loansDueSoon<L extends Pick<Loan, 'borrower' | 'due'>>(player: string, round: number, loans: readonly L[]): L[] {
  return loans.filter((l) => l.borrower === player && l.due <= round + 1).sort((a, b) => a.due - b.due)
}

/**
 * Sổ nợ khi một người ra khỏi ván (BR-CN35-07): họ nợ ai thì xoá; ai nợ họ thì chuyển sang người nhận tài sản
 * (`heir`, rỗng là ngân hàng), người nhận nợ chính mình thì xoá.
 */
export function loansAfterExit(player: string, heir: string, loans: readonly Loan[]): Loan[] {
  return loans
    .filter((l) => l.borrower !== player)
    .map((l) => (l.lender === player ? { ...l, lender: heir } : l))
    .filter((l) => l.lender !== l.borrower)
}
