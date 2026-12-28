import { DECK_NAMES, SALARY, STATION_RENT, UTILITY_RENT, rentFactor, riftOf, tileAt, tileInfo, skyOf, type Isle, type RiftTile, type SkyTile, type Tile } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { RentSteps, TileHead } from './Decide'
import { Icon } from './Hud'
import { skyNote } from './Sky'
import { tilesOf } from './board/Labels'
import { cr, levelText, playerName, riftText, skyText } from './text'

const DEAL_TEXT = { buy: 'Mua xong bạn', build: 'Xây thêm một cấp thì bạn', rent: 'Ghé ô này, trả thuê xong bạn' } as const

function about(tile: Tile | RiftTile | SkyTile, round: number): string {
  switch (tile.kind) {
    case 'cloud':
    case 'lotus':
      return skyText(tile.power)
    case 'rift':
      return riftText(tile.power, round)
    case 'salary':
      return `Tới hay đi qua thì nhận ${cr(SALARY)}.`
    case 'event':
      return `Rút một lá ${DECK_NAMES[tile.deck]}.`
    case 'signalLost':
      return 'Đi vào bình thường thì chỉ dừng chân. Bị đưa ra đây thì mất sóng, phải tìm cách ra.'
    case 'fee':
      return `Trả ngân hàng ${cr(tile.amount)}.`
    case 'festival':
      return 'Chọn một ô đất của mình để mở hội chợ: ô đó thu thuê gấp đôi.'
    case 'transfer':
      return 'Bị đưa thẳng ra Đảo Mất Sóng, không nhận lương.'
    default:
      return ''
  }
}

/** Chọn ô bằng danh sách, cho người không bấm được trên bàn (YC-30). */
export function TileSelect({ isle, tile, onSelect }: { isle: Isle; tile: number | null; onSelect: (tile: number | null) => void }) {
  return (
    <label className="tile-select">
      Xem thông tin một ô
      <select value={tile ?? ''} onChange={(e) => onSelect(e.target.value === '' ? null : Number(e.target.value))} data-testid="tile-select">
        <option value="">Chạm trên bàn hoặc chọn ở đây</option>
        {tilesOf(isle).map((t) => (
          <option key={t.id} value={t.id}>
            {String(t.id).padStart(2, '0')} {t.name}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Thông tin ô đang chọn: chủ, giá, thuê, số dư nếu mua hay trả. */
export function TileInfoCard({ snapshot, me, id, onClose }: { snapshot: GameSnapshot; me: string | null; id: number; onClose: () => void }) {
  const tile = tileAt(id)
  if (!tile) return null
  const viewer = me ? snapshot.players[me] : undefined
  const info = tileInfo({
    tile: id,
    me: me ?? '',
    credits: viewer?.credits ?? 0,
    owners: snapshot.owners,
    levels: snapshot.levels,
    round: snapshot.round,
    festival: snapshot.festival,
  })
  const pledge = snapshot.loans.find((l) => l.tile === id)
  const owner = info?.owner ? snapshot.players[info.owner] : undefined
  const built = info && info.level > 0 ? `, ${levelText(info.level)}` : ''
  const factor = rentFactor(snapshot.round)
  const n = (x: number) => x.toLocaleString('vi-VN')
  const now = skyNote(snapshot, id, me)
  return (
    <div className="card tile-info" data-testid="tile-info">
      <TileHead tile={id} state={!info ? `Ô ${riftOf(id) ? 'mới ở khe' : skyOf(id)?.kind === 'lotus' ? 'sen quanh ổ rồng' : skyOf(id) ? 'mây' : String(id).padStart(2, '0')}` : owner ? (info.owner === me ? `Đất của bạn${built}` : `Của ${owner.name}${built}`) : 'Chưa ai mua'} />
      <button className="close" aria-label="Đóng" onClick={onClose} data-testid="tile-close">
        <Icon name="close" size={22} />
      </button>
      <div className="body">
        <p className="note">{tile.kind === 'lot' ? `“${tile.joke}”` : about(tile, snapshot.round)}</p>
        {info && (
          <p className="price">
            Giá mua <b>{cr(info.price)}</b>
            {info.festival && <b className="festival">Đang có hội chợ, thuê gấp đôi</b>}
          </p>
        )}
        {tile.kind === 'lot' && <RentSteps snapshot={snapshot} tile={id} owner={info?.owner || (me ?? '?')} />}
        {tile.kind === 'station' && (
          <dl className="steps four">
            {STATION_RENT.slice(1).map((rent, i) => (
              <div key={i} className={owner && info!.rent === Math.ceil(rent * factor) ? 'on' : undefined}>
                <dt>{i + 1} bến</dt>
                <dd>{n(Math.ceil(rent * factor))}</dd>
              </div>
            ))}
          </dl>
        )}
        {tile.kind === 'utility' && (
          <p className="note">
            Khách trả {n(UTILITY_RENT[1] * factor)} lần điểm tung, {n(UTILITY_RENT[2] * factor)} lần nếu có cả hai công ty.
          </p>
        )}
        {now && <p className="hint" data-testid="tile-sky">{now}</p>}
        {pledge && <p className="hint" data-testid="tile-pledged">Đang làm tin cho {pledge.lender ? playerName(snapshot, pledge.lender) : 'ngân hàng'}, tới vòng {pledge.due}.</p>}
        {info?.takeOver != null && <p className="hint">Muốn mua lại phải trả chủ {cr(info.takeOver)}. Lên khách sạn thì không ai mua lại được.</p>}
        {viewer && !viewer.bankrupt && info?.deal && (
          <p className={info.deal.after < 0 ? 'hint warn' : 'hint'}>
            {DEAL_TEXT[info.deal.kind]} {info.deal.after < 0 ? `thiếu ${cr(-info.deal.after)}` : `còn ${cr(info.deal.after)}`}.
          </p>
        )}
      </div>
    </div>
  )
}
