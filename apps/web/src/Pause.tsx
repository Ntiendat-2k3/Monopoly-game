import { useState } from 'react'
import type { GameSnapshot } from '@benden/protocol'

function names(snapshot: GameSnapshot, seats: string[]) {
  return seats.map((id) => snapshot.players[id]?.name ?? '?').join(', ')
}

/** Ván đang tạm dừng: vì sao, chờ ai, và làm được gì (CN-12). */
export function PauseBanner({
  snapshot,
  me,
  online,
  onResume,
  onRemove,
  onBot,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onResume: () => void
  onRemove: (seat: string) => void
  onBot: (seat: string) => void
}) {
  const saved = snapshot.pause.reason === 'saved'
  const absent = snapshot.order.filter((id) => snapshot.players[id]?.absent && !snapshot.players[id]?.bot)
  const missing = snapshot.order.filter((id) => !snapshot.players[id]?.connected && !snapshot.players[id]?.bot)
  const playing = !!me && snapshot.order.includes(me)
  return (
    <div className="pause">
      <p data-testid="pause-banner">
        {saved ? 'Ván đã lưu và tạm dừng' : `Tạm dừng: chờ ${names(snapshot, absent)} vào lại`}
      </p>
      {saved && playing && (
        <button className="primary" disabled={!online || missing.length > 0} onClick={onResume} data-testid="resume">
          {missing.length > 0 ? `Chờ đủ người: ${names(snapshot, missing)}` : 'Chơi tiếp'}
        </button>
      )}
      {playing &&
        !snapshot.vote.id &&
        absent.map((id) => (
          <div className="row" key={id}>
            <button className="primary" disabled={!online} onClick={() => onBot(id)} data-testid={`bot-${id}`}>
              Cho bot đánh thay: {names(snapshot, [id])}
            </button>
            <button disabled={!online} onClick={() => onRemove(id)} data-testid={`remove-${id}`}>
              Cho rời ván: {names(snapshot, [id])}
            </button>
          </div>
        ))}
    </div>
  )
}

/** Bot đang đánh thay ai (CN-13); vẫn cho rời ván được. */
export function BotBanner({
  snapshot,
  me,
  online,
  onRemove,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onRemove: (seat: string) => void
}) {
  const bots = snapshot.order.filter((id) => snapshot.players[id]?.bot)
  if (bots.length === 0) return null
  return (
    <div className="pause">
      <p data-testid="bot-banner">Bot đang đánh thay {names(snapshot, bots)}: chỉ tung và trả nợ</p>
      {me &&
        snapshot.order.includes(me) &&
        !snapshot.vote.id &&
        bots.map((id) => (
          <button key={id} disabled={!online} onClick={() => onRemove(id)} data-testid={`remove-${id}`}>
            Cho rời ván: {names(snapshot, [id])}
          </button>
        ))}
    </div>
  )
}

/** Phiếu đang mở: tạm dừng, cho người vắng rời ván hay cho bot đánh thay (BR-CN12-02). */
export function VotePanel({
  snapshot,
  me,
  online,
  onAnswer,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onAnswer: (voteId: string, agree: boolean) => void
}) {
  const v = snapshot.vote
  const wish = {
    '': '',
    pause: 'lưu và tạm dừng',
    remove: `cho ${names(snapshot, [v.target])} rời ván`,
    bot: `cho bot đánh thay ${names(snapshot, [v.target])}`,
  }[v.kind]
  if (!v.id) return null
  const voters = snapshot.order.filter((id) => id !== v.target && snapshot.players[id]?.connected)
  const agreed = voters.filter((id) => v.agreed.includes(id)).length
  return (
    <div className="pause" data-testid="vote">
      <p>
        {names(snapshot, [v.by])} đề nghị {wish} ({agreed}/
        {voters.length} đồng ý)
      </p>
      {me && voters.includes(me) && (
        <div className="row">
          {!v.agreed.includes(me) && (
            <button className="primary" disabled={!online} onClick={() => onAnswer(v.id, true)} data-testid="vote-yes">
              Đồng ý
            </button>
          )}
          <button disabled={!online} onClick={() => onAnswer(v.id, false)} data-testid="vote-no">
            {v.by === me ? 'Rút lại' : 'Không'}
          </button>
        </div>
      )}
    </div>
  )
}

/** Lưu và tạm dừng, Bỏ cuộc (bấm hai bước để không bấm nhầm). */
export function LeaveControls({
  online,
  canPause,
  onPause,
  onSurrender,
}: {
  online: boolean
  canPause: boolean
  onPause: () => void
  onSurrender: () => void
}) {
  const [asking, setAsking] = useState(false)
  if (asking) {
    return (
      <div className="pause">
        <p>Bỏ cuộc thì bạn bị loại, nhà đất về ngân hàng hoặc chủ nợ. Không lấy lại được.</p>
        <div className="row">
          <button disabled={!online} onClick={onSurrender} data-testid="surrender-confirm">
            Bỏ cuộc thật
          </button>
          <button className="primary" onClick={() => setAsking(false)}>
            Chơi tiếp
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="row">
      {canPause && (
        <button disabled={!online} onClick={onPause} data-testid="request-pause">
          Lưu và tạm dừng
        </button>
      )}
      <button disabled={!online} onClick={() => setAsking(true)} data-testid="surrender">
        Bỏ cuộc
      </button>
    </div>
  )
}
