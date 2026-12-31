import type { GameSnapshot, LogReason } from '@benden/protocol'
import { arrivalMs, type Roll } from './board/motion'

/** Bảy nét mặt của chân dung (BR-CN14-01). Bộ hoạt ảnh sau này ánh xạ từ đúng bảy tên này. */
export const MOODS = ['idle', 'turn', 'buy', 'collect', 'pay', 'trouble', 'win'] as const
export type Mood = (typeof MOODS)[number]

/** Một nét phản ứng giữ bao lâu rồi về nét thường. */
export const REACTION_MS = 2000

export type Transfer = { from: string; to: string; amount: number }
export type Reaction = {
  /** Mili giây kể từ lúc nhận trạng thái: việc do quân đi tới gây ra thì chờ quân tới nơi */
  at: number
  moods: Record<string, Mood>
  transfers: Transfer[]
  /** Chân dung duy nhất được nhún (YC-29) */
  lead: string
}

/** Nét mặt khi không có gì vừa xảy ra (BR-CN14-02). */
export function restingMood(s: GameSnapshot, id: string): Mood {
  const p = s.players[id]
  if (!p) return 'idle'
  if (s.phase === 'ended' && s.winner === id) return 'win'
  if (p.bankrupt || p.signalLost || s.debt.debtor === id) return 'trouble'
  if (s.turnStep === 'arrest' && s.turn === id) return 'trouble'
  return s.phase === 'playing' && s.turn === id ? 'turn' : 'idle'
}

const PAYER_MOOD: Partial<Record<LogReason, Mood>> = { buy: 'buy', takeover: 'buy', rent: 'pay', fee: 'pay', card: 'pay', signal: 'pay', refuse: 'pay', spared: 'collect', gift: 'win', snatch: 'trouble', tribute: 'pay', rob: 'trouble', drift: 'trouble', storm: 'trouble', scare: 'trouble', lanterns: 'pay', lion: 'win' }
/** Của trời cho: người nhận vui, không có ai trả (CN-38). */
const LUCKY_MOOD: Partial<Record<LogReason, Mood>> = { catch: 'win', drift: 'collect', kin: 'collect', lucky: 'collect' }

/** Phản ứng cho một lần đổi trạng thái; null là không ai đổi nét. */
export function reactions(prev: GameSnapshot, next: GameSnapshot, roll: Roll | null, reduced: boolean): Reaction | null {
  const seen = prev.log[prev.log.length - 1]?.seq ?? 0
  const moods: Record<string, Mood> = {}
  const transfers: Transfer[] = []
  let lead = ''
  for (const e of next.log) {
    const mood = PAYER_MOOD[e.reason]
    const lucky = LUCKY_MOOD[e.reason]
    if (e.seq > seen && lucky && next.players[e.to]) {
      moods[e.to] = lucky
      lead = e.to
    }
    if (e.seq <= seen || !mood || !next.players[e.from]) continue
    moods[e.from] = mood
    lead = e.from
    // Bị mua lại đất: chủ cũ được tiền mà vẫn buồn.
    if (e.reason === 'takeover' && next.players[e.to]) moods[e.to] = 'trouble'
    // Khách vào mà khỏi trả tiền: chủ nhà ngậm ngùi.
    if (e.reason === 'spared' && next.players[e.to]) {
      moods[e.to] = 'trouble'
      lead = e.to
    }
    if ((e.reason === 'rent' || e.reason === 'gift') && next.players[e.to]) {
      moods[e.to] = 'collect'
      lead = e.to
      transfers.push({ from: e.from, to: e.to, amount: e.amount })
    }
  }
  return lead ? { at: arrivalMs(roll, reduced), moods, transfers, lead } : null
}
