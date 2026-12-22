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
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  onResume: () => void
  onRemove: (seat: string) => void
}) {
  const saved = snapshot.pause.reason === 'saved'
  const absent = snapshot.order.filter((id) => snapshot.players[id]?.absent)
  const missing = snapshot.order.filter((id) => !snapshot.players[id]?.connected)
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
          <button key={id} disabled={!online} onClick={() => onRemove(id)} data-testid={`remove-${id}`}>
            Cho rời ván: {names(snapshot, [id])}
          </button>
        ))}
    </div>
  )
}

/** Phiếu đang mở: tạm dừng hay cho người vắng rời ván (BR-CN12-02). */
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
  if (!v.id) return null
  const voters = snapshot.order.filter((id) => id !== v.target && snapshot.players[id]?.connected)
  const agreed = voters.filter((id) => v.agreed.includes(id)).length
  return (
    <div className="pause" data-testid="vote">
      <p>
        {names(snapshot, [v.by])} đề nghị {v.kind === 'pause' ? 'lưu và tạm dừng' : `cho ${names(snapshot, [v.target])} rời ván`} ({agreed}/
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
