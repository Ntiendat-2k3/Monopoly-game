import type { ReactNode } from 'react'
import { BLESS_GIFT, BOARD, CLOUD_BASE, LOCK_ROUNDS, LOTUS_COUNT, RIFTS, STEER_MAX, STEER_MIN, advance, isleChooser, levelOf, ringWalk, skyRent, tileAt } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { tileGroup } from './board/layout'
import { SKY_ART } from './board/skyArt'
import { rentAt } from './Decide'
import { cr, levelName, playerName, tileName } from './text'

// Đảo bay (CN-41): các bảng chọn của vòng 21, ô mây và vòng sen.

export type IslePick = 'sky' | 'broken'

/** Ai đang chọn kiểu đảo cho cả bàn; rỗng là không ai. */
export const chooserOf = (s: GameSnapshot): string => (s.turnStep === 'isle' ? isleChooser(Object.entries(s.players).map(([id, p]) => ({ id, connected: p.connected, outBy: p.outBy }))) : '')

type Row = { key: string | number; color: string; title: string; about: ReactNode }
/** Danh sách chọn một: dùng chung cho mọi bảng ở đây. */
function Rows<K extends string | number>({ label, rows, pick, onPick, id }: { label: string; rows: (Row & { key: K })[]; pick: K; onPick: (key: K) => void; id: string }) {
  return (
    <div className="lands">
      <section role="radiogroup" aria-label={label}>
        {rows.map((r) => (
          <button key={r.key} className="land-row" role="radio" aria-checked={pick === r.key} onClick={() => onPick(r.key)} data-testid={`${id}-${r.key}`}>
            <i className="stripe" style={{ background: r.color }} />
            <span className="what">
              <strong>{r.title}</strong>
              <small>
                <span>{r.about}</span>
              </small>
            </span>
            <i className="dot" aria-hidden="true" />
          </button>
        ))}
      </section>
    </div>
  )
}

/** Vòng 21: chủ phòng chọn đảo bay lên trời hay chìm xuống biển (YC-179). */
export function IslePanel({ pick, onPick }: { pick: IslePick; onPick: (isle: IslePick) => void }) {
  return (
    <section className="card sheet" aria-label="Chọn kiểu đảo" data-testid="isle-panel">
      <h2>Rồng đưa đảo đi đâu?</h2>
      <p className="intro">Bạn chọn cho cả bàn. Hết giờ thì rồng tự chọn.</p>
      <Rows
        label="Kiểu đảo"
        id="isle"
        pick={pick}
        onPick={onPick}
        rows={[
          { key: 'sky', color: '#8C6BD8', title: 'Bay lên trời', about: `Nhà giữ nguyên. Thêm 8 ô mây, vòng sen và trứng rồng. Không còn bão, không còn trộm.` },
          { key: 'broken', color: '#1FA39A', title: 'Chìm xuống biển', about: `Nhà cao nhất của mỗi người mất một cấp. Đảo vỡ bốn, thêm ${RIFTS.length} ô khe.` },
        ]}
      />
    </section>
  )
}

/** Khóa Xích chọn ô để khóa, Thang Xuống chọn bến để về. */
export function TilePick({ snapshot, tiles, pick, onPick }: { snapshot: GameSnapshot; tiles: readonly number[]; pick: number; onPick: (tile: number) => void }) {
  const lock = snapshot.turnStep === 'lock'
  const about = (tile: number) => {
    const owner = snapshot.owners[String(tile)]
    if (!owner) return 'Chưa ai mua'
    const level = levelOf(snapshot.levels, tile)
    const whose = owner === snapshot.turn ? 'Của bạn' : `Của ${playerName(snapshot, owner)}`
    return `${whose}${level > 0 ? `, ${levelName(level).toLowerCase()}` : ''}, thuê ${rentAt(snapshot, tile, owner, level)}`
  }
  return (
    <section className="card sheet" aria-label={lock ? 'Khóa Xích' : 'Thang Xuống'} data-testid="tile-pick">
      <h2>{lock ? 'Khóa Xích: khóa ô nào?' : 'Thang Xuống: về bến nào?'}</h2>
      <p className="intro">{lock ? `Ô bị khóa không thu được thuê tới hết vòng ${snapshot.round + LOCK_ROUNDS}. Chạm ô trên bàn cũng được.` : 'Xuống bến của người khác thì vẫn trả thuê. Chạm ô trên bàn cũng được.'}</p>
      <Rows label="Chọn ô" id="tile-option" pick={pick} onPick={onPick} rows={tiles.map((tile) => ({ key: tile, color: tileGroup(tileAt(tile)!).color, title: tileName(tile), about: about(tile) }))} />
    </section>
  )
}

/** Đi `steps` ô thì tới đâu; đang ở vòng sen thì hết vòng là xuống lại bến. */
export function steerTo(s: GameSnapshot, me: string, steps: number): number {
  const p = s.players[me]!
  return p.ringFrom >= 0 ? ringWalk({ position: p.position, from: p.ringFrom, left: p.ringLeft, doubles: p.doubles }, steps).position : advance(p.position, steps, s.isle).position
}
export const STEERS = Array.from({ length: STEER_MAX - STEER_MIN + 1 }, (_, i) => i + STEER_MIN)

/** Cầu Vồng: lượt này tự chọn đi mấy ô thay cho tung. */
export function SteerPanel({ snapshot, me, pick, onPick }: { snapshot: GameSnapshot; me: string; pick: number; onPick: (steps: number) => void }) {
  const about = (tile: number) => {
    const owner = snapshot.owners[String(tile)]
    if (owner === me) return 'Đất của bạn'
    if (owner) return `Của ${playerName(snapshot, owner)}, thuê ${rentAt(snapshot, tile, owner, levelOf(snapshot.levels, tile))}`
    return tileGroup(tileAt(tile)!).name
  }
  return (
    <section className="card sheet" aria-label="Cầu Vồng" data-testid="steer-panel">
      <h2>Cầu Vồng: đi mấy ô?</h2>
      <p className="intro">Lượt này bạn tự chọn, khỏi tung.</p>
      <Rows
        label="Số ô"
        id="steer"
        pick={pick}
        onPick={onPick}
        rows={STEERS.map((steps) => {
          const tile = steerTo(snapshot, me, steps)
          return { key: steps, color: tileGroup(tileAt(tile)!).color, title: `${steps} ô, tới ${tileName(tile)}`, about: about(tile) }
        })}
      />
    </section>
  )
}

/** Đứng ở bến: lên vòng sen quanh ổ rồng hay ở lại. */
export function ClimbPanel() {
  return (
    <section className="card sheet" aria-label="Vòng sen" data-testid="climb-panel">
      <h2>Lên vòng sen không?</h2>
      <p className="intro">
        {LOTUS_COUNT} ô sen quanh ổ rồng, ở đó không ai thu thuê bạn. Hết một vòng hay tung ra đôi thì xuống lại bến này.
      </p>
    </section>
  )
}

/** Vì sao thuê ô này đang khác thường, để người xem ô biết trước; rỗng là không có gì. */
export function skyNote(s: GameSnapshot, tile: number, me: string | null): string {
  if (s.isle !== 'sky' || tile < 0 || tile >= BOARD.length) return ''
  if (s.owners[String(tile)] === me && me) return s.sky.hatched > 0 && skyRent(2, tile, s.round, { ...s.sky, home: -1, eclipse: 0, locks: {} }, false).cut === 'bless' ? `Rồng đang chúc phúc cạnh này: bạn dừng ở đây được ${cr(BLESS_GIFT)}.` : ''
  const { cut } = skyRent(2, tile, s.round, s.sky, false)
  return {
    '': '',
    perch: 'Rồng con đang đậu ở đây: ai vào cũng khỏi trả thuê.',
    lock: `Đang bị khóa tới hết vòng ${s.sky.locks[String(tile)] ?? s.round}: không thu được thuê.`,
    eclipse: 'Nguyệt Thực: vòng này thuê còn một nửa.',
    bless: 'Rồng đang chúc phúc cạnh này: thuê còn một nửa.',
    card: '',
  }[cut]
}

/** Hình nhỏ của ô mây hay ô sen, vẽ đúng như trên bàn. */
export function SkyMark({ tile, size = 40 }: { tile: number; size?: number }) {
  const t = tileAt(tile)
  if (!t || tile < CLOUD_BASE || (t.kind !== 'cloud' && t.kind !== 'lotus')) return null
  return (
    <canvas
      width={120}
      height={120}
      style={{ width: size, height: size }}
      aria-hidden="true"
      ref={(canvas) => {
        const g = canvas?.getContext('2d')
        if (!g) return
        g.reset()
        g.translate(60, 60)
        g.scale(0.48, 0.48)
        g.lineWidth = 15
        g.lineJoin = g.lineCap = 'round'
        g.strokeStyle = '#2B2350'
        g.fillStyle = tileGroup(t).color
        SKY_ART[t.power](g)
      }}
    />
  )
}
