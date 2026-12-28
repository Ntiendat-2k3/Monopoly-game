import { BOARD, SCARE_TAKE, canHaunt, hauntOdds, tileAt } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { isGhost } from './board/acts'
import { tileGroup } from './board/layout'
import { Icon } from './Hud'
import { cr, playerName, tileName } from './text'

/** Bao nhiêu ô được gợi ý trong bảng; ô khác thì chạm trên bàn. */
const HINTS = 8

/** Ai còn đi lại được trên bàn: người đang ở tù hay ở vòng sen thì không tới đâu cả. */
const walkers = (s: GameSnapshot) => s.order.filter((id) => !s.players[id]!.signalLost && s.players[id]!.ringFrom < 0)
const oddsAt = (s: GameSnapshot, tile: number) => walkers(s).map((id) => ({ id, ways: hauntOdds(tile, s.players[id]!.position, s.isle) }))

/** Những ô ma dời tới được, dễ trúng nhất đứng đầu. */
export function hauntSpots(s: GameSnapshot): number[] {
  const ghosts = Object.entries(s.players).flatMap(([id, p]) => (isGhost(p) ? [{ id, tile: p.haunt }] : []))
  const odds = new Map(BOARD.map((t) => [t.id, oddsAt(s, t.id).reduce((sum, x) => sum + x.ways, 0)]))
  return BOARD.map((t) => t.id)
    .filter((tile) => canHaunt(tile, ghosts))
    .sort((a, b) => odds.get(b)! - odds.get(a)! || a - b)
}

/** Ma chọn chỗ ám (YC-177). */
export function HauntPanel({ snapshot, tiles, pick, onPick, onClose }: { snapshot: GameSnapshot; tiles: readonly number[]; pick: number; onPick: (tile: number) => void; onClose: () => void }) {
  const about = (tile: number) => {
    const near = oddsAt(snapshot, tile).filter((x) => x.ways > 0).sort((a, b) => b.ways - a.ways)
    return near.length > 0 ? near.map((x) => `${playerName(snapshot, x.id)} ${Math.round((x.ways / 36) * 100)}%`).join(', ') : 'Chưa ai tới được ngay'
  }
  // Ô vừa chạm trên bàn mà không nằm trong gợi ý thì đứng đầu cho thấy.
  const hints = tiles.slice(0, HINTS)
  const shown = hints.includes(pick) ? hints : [pick, ...hints]
  return (
    <section className="card sheet" aria-label="Đi ám" data-testid="haunt-panel">
      <div className="head">
        <h2>Ám ở đâu?</h2>
        <button className="close" aria-label="Đóng bảng" onClick={onClose}>
          <Icon name="close" size={22} />
        </button>
      </div>
      <p className="intro">Ai dừng ở ô đó hay ô sát bên thì rơi {cr(SCARE_TAKE)} cho người nghèo nhất. Chạm một ô trên bàn rồi bấm Ám cũng được.</p>
      <div className="lands">
        <section role="radiogroup" aria-label="Chọn ô để ám">
          {shown.map((tile) => (
            <button key={tile} className="land-row" role="radio" aria-checked={pick === tile} onClick={() => onPick(tile)} data-testid={`haunt-option-${tile}`}>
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
