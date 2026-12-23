import { BOARD, tileInfo } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { DISTRICT_COLOR, DISTRICT_NAME } from './board/layout'
import { Badge } from './characters'

const KIND_TEXT = {
  salary: 'Tới hay đi qua thì nhận 200 CR.',
  event: 'Rút một lá sự kiện.',
  signalLost: 'Đi vào bình thường thì chỉ dừng chân. Bị đưa vào đây thì mất tín hiệu.',
  fee: 'Trả 100 CR phí hạ tầng cho ngân hàng.',
  transfer: 'Bị đưa thẳng tới ô 09, mất tín hiệu, không nhận lương.',
} as const

const DEAL_TEXT = { buy: 'Mua xong', build: 'Xây thêm một cấp thì', rent: 'Trả thuê xong' } as const
const LEVELS = ['Chưa có nhà', '1 nhà', '2 nhà', '3 nhà', '4 nhà', 'Khách sạn']

/** Chọn ô bằng danh sách, cho người không bấm được trên bàn; dưới là thông tin ô đang chọn (YC-30). */
export function TilePanel({
  snapshot,
  me,
  tile,
  onSelect,
}: {
  snapshot: GameSnapshot
  me: string | null
  tile: number | null
  onSelect: (tile: number | null) => void
}) {
  return (
    <section className="tile-panel">
      <label className="tile-select">
        Xem ô
        <select value={tile ?? ''} onChange={(e) => onSelect(e.target.value === '' ? null : Number(e.target.value))} data-testid="tile-select">
          <option value="">Chạm trên bàn hoặc chọn ở đây</option>
          {BOARD.map((t) => (
            <option key={t.id} value={t.id}>
              {String(t.id).padStart(2, '0')} {t.name}
            </option>
          ))}
        </select>
      </label>
      {tile !== null && <TileInfoCard snapshot={snapshot} me={me} id={tile} onClose={() => onSelect(null)} />}
    </section>
  )
}

function TileInfoCard({ snapshot, me, id, onClose }: { snapshot: GameSnapshot; me: string | null; id: number; onClose: () => void }) {
  const tile = BOARD[id]
  if (!tile) return null
  const viewer = me ? snapshot.players[me] : undefined
  const info = tileInfo({
    tile: id,
    me: me ?? '',
    credits: viewer?.credits ?? 0,
    owners: snapshot.owners,
    levels: snapshot.levels,
    mortgaged: snapshot.mortgaged,
    round: snapshot.round,
  })
  const owner = info?.owner ? snapshot.players[info.owner] : undefined
  return (
    <div className="tile-info" data-testid="tile-info">
      <header>
        <h2>
          {String(id).padStart(2, '0')} · {tile.name}
        </h2>
        <button onClick={onClose} data-testid="tile-close">
          Đóng
        </button>
      </header>
      {tile.kind === 'lot' && (
        <p>
          <span className="district" style={{ background: DISTRICT_COLOR[tile.district] }} /> {DISTRICT_NAME[tile.district]}
        </p>
      )}
      {tile.kind !== 'lot' && tile.kind !== 'ferry' && <p>{KIND_TEXT[tile.kind]}</p>}
      {info && (
        <dl>
          <dt>Chủ</dt>
          <dd>
            {owner && <Badge character={owner.character} />} {owner ? owner.name + (info.owner === me ? ' (bạn)' : '') : 'Chưa có chủ'}
          </dd>
          <dt>Giá mua</dt>
          <dd>{info.price} CR</dd>
          {tile.kind === 'lot' && (
            <>
              <dt>Công trình</dt>
              <dd>{LEVELS[info.level]}</dd>
            </>
          )}
          <dt>{owner ? 'Thuê hiện tại' : 'Thuê khi có chủ'}</dt>
          <dd>{info.mortgaged ? 'Đang thế chấp, không thu' : `${info.rent} CR`}</dd>
          {info.nextRent !== null && (
            <>
              <dt>Thuê khi lên {LEVELS[info.level + 1]?.toLowerCase()}</dt>
              <dd>{info.nextRent} CR</dd>
            </>
          )}
        </dl>
      )}
      {viewer && !viewer.bankrupt && info?.deal && (
        <p className={info.deal.after < 0 ? 'deal warn' : 'deal'}>
          {DEAL_TEXT[info.deal.kind]} {info.deal.after < 0 ? `thiếu ${-info.deal.after} CR` : `còn ${info.deal.after} CR`}
        </p>
      )}
    </div>
  )
}
