import { useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ANGRY_ROUND,
  BOARD,
  BUILD_COST,
  PUSH_BACK,
  SCARE_TAKE,
  RIFTS,
  EBB_ROUND,
  FLOOD_ROUND,
  SINK_ROUND,
  BLESS_END,
  BLESS_GIFT,
  EGG_CRACKS,
  GROWN_ROUND,
  HATCHLING_FOOD,
  LANTERN_GIFT,
  LANTERN_ROUND,
  LION_FROM,
  LION_GIFT,
  LOTUS_COUNT,
  LUCKY_GIFT,
  NEW_YEAR_GIFT,
  NEW_YEAR_ROUND,
  OFFERING,
  SKY_TILES,
  mawAt,
  treasureAt,
  type RiftPower,
  CARDS,
  CARD_CHOICES,
  DISTRICTS,
  FESTIVAL_TILE,
  LATER_SEAT_BONUS,
  MAX_BUILD_PER_VISIT,
  MAX_SIGNAL_TRIES,
  RENT_STEPS,
  SALARY,
  SIGNAL_FEE,
  SIGNAL_LOST_TILE,
  START_CREDITS,
  STATION_RENT,
  TRANSFER_TILE,
  BANK_CAP,
  bankCap,
  BANK_RATE,
  BANK_TERM,
  EXTRA_ROUNDS,
  STORM_FROM,
  STORM_HITS,
  THIEF_FROM,
  THIEF_REST,
  THIEF_TAKE,
  TRIBUTE_EVERY,
  SPRAY_EVERY,
  SPRAY_FIRST,
  SPRAY_GIFT,
  GIFT_AMOUNTS,
  LOAN_RATES,
  LOAN_TERMS,
  OWED_RENT_TERM,
  TRADE_COUNTERS,
  UTILITY_RENT,
  buildCostOf,
  deckOf,
  houseSaleValue,
  landSaleValue,
  tributeShare,
  lotsIn,
  tetDay,
  takeOverPrice,
  type DeckId,
  type LotTile,
  type Tile,
} from '@benden/rules'
import { DISTRICT_COLOR, DISTRICT_INK, DISTRICT_NAME, STRIP_DEPTH, tileGroup, tilePlacement } from './board/layout'
import { PASS_NAME, cr, effectText, skyText, tileName } from './text'

const n = (x: number) => x.toLocaleString('vi-VN')
/** Mức thuê cuối cùng, để nói rồng tặng và đòi tới bao nhiêu. */
const LAST_STEP = RENT_STEPS[0]
const FIRST_STEP = RENT_STEPS[2]
const feeOf = (tile: Tile) => (tile.kind === 'fee' ? tile.amount : 0)
/** Ô làm ví dụ cho hình cấp nhà và giá bán lại: Phố Tan Ca. */
const SAMPLE = BOARD[14] as LotTile
const LEVELS = ['Đất', '1 nhà', '2 nhà', '3 nhà', '4 nhà', 'Khách sạn']

// ---------- Hình vẽ ----------

type Mark = 'start' | 'jail' | 'fair' | 'police' | 'station' | 'power' | 'water' | 'luck' | 'oops' | 'fee'
const markOf = (tile: Tile): Mark | null => {
  switch (tile.kind) {
    case 'salary': return 'start'
    case 'signalLost': return 'jail'
    case 'festival': return 'fair'
    case 'transfer': return 'police'
    case 'station': return 'station'
    case 'utility': return tile.id === 12 ? 'power' : 'water'
    case 'event': return tile.deck === 'hen-xui' ? 'luck' : 'oops'
    case 'fee': return 'fee'
    case 'lot': return null
  }
}

/** Hình nhỏ trong khung 24 × 24, dùng chung cho sơ đồ bàn và phần chú thích. */
function MarkShape({ mark }: { mark: Mark }) {
  const line = { fill: 'none', stroke: '#2B2350', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  switch (mark) {
    case 'start':
      return <><circle cx="12" cy="12" r="9" fill="#FFB829" stroke="#2B2350" strokeWidth="2" /><path d="M12 7v10M8.500 10.500 12 7l3.500 3.500" {...line} /></>
    case 'jail':
      return <><rect x="3" y="4" width="18" height="16" rx="2" fill="#fff" stroke="#2B2350" strokeWidth="2" /><path d="M8 4v16M12 4v16M16 4v16" {...line} /></>
    case 'fair':
      return <><path d="M3 11 12 3l9 8Z" fill="#FF4B8B" stroke="#2B2350" strokeWidth="2" strokeLinejoin="round" /><path d="M5 11v9h14v-9M12 14v6" {...line} /></>
    case 'police':
      return <><path d="M3 17v-5l3-1 2-4h8l2 4 3 1v5Z" fill="#fff" stroke="#2B2350" strokeWidth="2" strokeLinejoin="round" /><rect x="10" y="3.500" width="4" height="3.500" fill="#E23B3B" /><circle cx="7.500" cy="17.500" r="2.200" fill="#2B2350" /><circle cx="16.500" cy="17.500" r="2.200" fill="#2B2350" /></>
    case 'station':
      return <><rect x="3" y="5" width="18" height="12" rx="3" fill="#9C8FE0" stroke="#2B2350" strokeWidth="2" /><path d="M3 11h18M9 5v6M15 5v6" {...line} /><circle cx="7.500" cy="18" r="2.200" fill="#2B2350" /><circle cx="16.500" cy="18" r="2.200" fill="#2B2350" /></>
    case 'power':
      return <path d="M13.500 2 5 13.500h6L10 22l9-12h-6.500Z" fill="#FFD02E" stroke="#2B2350" strokeWidth="2" strokeLinejoin="round" />
    case 'water':
      return <path d="M12 2.500c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0c0-3.500 2.500-6.500 6.500-11.500Z" fill="#5CC3F2" stroke="#2B2350" strokeWidth="2" />
    case 'luck':
      return <><path d="M4 10h16v10H4Z" fill="#E23B3B" stroke="#2B2350" strokeWidth="2" strokeLinejoin="round" /><path d="M3 7h18v3.500H3ZM12 7v13M12 7C9 7 7 5.500 8 4s3.500 0 4 3c.5-3 3-4.500 4-3s-1 3-4 3Z" fill="#FFB829" stroke="#2B2350" strokeWidth="1.600" strokeLinejoin="round" /></>
    case 'oops':
      return <><path d="M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 0A4 4 0 0 1 17 14Z" fill="#B9B3D6" stroke="#2B2350" strokeWidth="2" strokeLinejoin="round" /><path d="m12.500 13-3 5h3.500l-1.500 4" {...line} stroke="#D98A00" /></>
    case 'fee':
      return <><rect x="2.500" y="6" width="19" height="12" rx="2" fill="#FF8FAE" stroke="#2B2350" strokeWidth="2" /><path d="M8 12h8" {...line} /></>
  }
}
const Icon = ({ mark }: { mark: Mark }) => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
    <MarkShape mark={mark} />
  </svg>
)

/** Ô khe làm gì, kể chung cho cả ván: số tiền nhân theo mức thuê. */
const RIFT_RULES: Record<RiftPower, string> = {
  scale: 'giữ một chiếc vảy, lần trả thuê kế tiếp được miễn.',
  whirl: 'bị cuốn tới một ô bất kỳ trên đảo rồi làm theo ô đó.',
  treasure: `nhận ${cr(treasureAt(1))}, nhân theo mức thuê của vòng.`,
  maw: `một mình nộp một phần cống cho rồng: ${cr(mawAt(1))}, nhân theo mức thuê của vòng.`,
  breath: `chọn một người, thổi họ lùi ${PUSH_BACK} ô.`,
  swap: 'chọn một người để đổi chỗ.',
  pearl: 'được tung thêm một lượt.',
  ride: 'bay tới ô bất kỳ, qua Lãnh Lương vẫn nhận lương.',
}

/** Sơ đồ 40 ô nhìn từ trên xuống, xếp đúng như bàn 3D (12 × 12 đơn vị, mỗi đơn vị 30). */
function BoardMap() {
  const U = 30
  return (
    <svg className="map" viewBox="-4 -4 368 368" role="img" aria-label="Sơ đồ bàn 40 ô: Lãnh Lương ở góc dưới phải, đi theo chiều kim đồng hồ" data-testid="rules-map">
      <defs>
        <marker id="mui-ten" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto">
          <path d="M0 0 10 5 0 10Z" fill="#FFB829" />
        </marker>
      </defs>
      <rect x="-4" y="-4" width="368" height="368" rx="12" fill="#7A4A2B" />
      <rect x="45" y="45" width="270" height="270" fill="#8CCB6B" />
      {BOARD.map((tile) => {
        const p = tilePlacement(tile.id)
        const [w, d] = [p.width * U, p.depth * U]
        const mark = markOf(tile)
        return (
          <g key={tile.id} data-tile={tile.id} transform={`translate(${(p.x + 6) * U} ${(p.z + 6) * U})`}>
            <g transform={`rotate(${(-p.rotation * 180) / Math.PI})`}>
              <rect x={-w / 2} y={-d / 2} width={w} height={d} fill={tile.kind === 'lot' ? '#FFF6E6' : tileGroup(tile).color} stroke="#2B2350" strokeWidth="1.200" />
              {tile.kind === 'lot' && <rect x={-w / 2} y={-d / 2} width={w} height={STRIP_DEPTH * U} fill={DISTRICT_COLOR[tile.district]} stroke="#2B2350" strokeWidth="1.200" />}
            </g>
            {mark && (
              <g transform={w === d ? 'translate(-15 -15) scale(1.250)' : 'translate(-11 -11) scale(.92)'}>
                <MarkShape mark={mark} />
              </g>
            )}
          </g>
        )
      })}
      <g className="corner">
        <text x="309" y="306" textAnchor="end">Lãnh Lương</text>
        <text x="51" y="306">Đảo Mất Sóng</text>
        <text x="51" y="62">Hội Chợ Quẩy</text>
        <text x="309" y="62" textAnchor="end">Bị Tóm</text>
      </g>
      <path d="M232 262H112a14 14 0 0 1-14-14V112a14 14 0 0 1 14-14h136a14 14 0 0 1 14 14v112" fill="none" stroke="#FFB829" strokeWidth="9" strokeLinecap="round" markerEnd="url(#mui-ten)" />
      <text className="way" x="180" y="166" textAnchor="middle">Xuất phát ở</text>
      <text className="way" x="180" y="186" textAnchor="middle">Lãnh Lương, đi</text>
      <text className="way" x="180" y="206" textAnchor="middle">theo mũi tên</text>
    </svg>
  )
}

/** Nhà con hoặc khách sạn, đứng trên đường `y`. */
function Houses({ level, x, y }: { level: number; x: number; y: number }) {
  if (level === 0) return <rect x={x - 12} y={y - 4} width="24" height="4" fill="#8CCB6B" stroke="#2B2350" strokeWidth="1.200" />
  if (level === 5)
    return (
      <g stroke="#2B2350" strokeWidth="1.400" strokeLinejoin="round">
        <rect x={x - 12} y={y - 28} width="24" height="28" fill="#FF4B8B" />
        <path d={`M${x - 15} ${y - 28}h30l-5-7h-20Z`} fill="#FFB829" />
        <path d={`M${x - 6} ${y - 22}v4M${x + 6} ${y - 22}v4M${x - 6} ${y - 13}v4M${x + 6} ${y - 13}v4M${x} ${y}v-7`} stroke="#fff" strokeWidth="3" />
      </g>
    )
  return (
    <>
      {Array.from({ length: level }, (_, i) => {
        const cx = x + (level === 1 ? 0 : i % 2 ? 9 : -9)
        const cy = y - (i > 1 ? 18 : 0)
        return (
          <g key={i} stroke="#2B2350" strokeWidth="1.300" strokeLinejoin="round">
            <rect x={cx - 6} y={cy - 9} width="12" height="9" fill="#fff" />
            <path d={`M${cx - 8} ${cy - 9} ${cx} ${cy - 16}l8 7Z`} fill="#E23B3B" />
          </g>
        )
      })}
    </>
  )
}

/** Cột thuê theo cấp của ô ví dụ: càng nhiều nhà, cột càng cao. */
function LevelChart() {
  const rents = [SAMPLE.rent, ...SAMPLE.houseRent]
  const top = Math.max(...rents)
  return (
    <svg className="chart" viewBox="0 0 350 214" role="img" aria-label={`Tiền thuê ${SAMPLE.name}: ${rents.map((r, i) => `${LEVELS[i]} ${n(r)}`).join(', ')}`}>
      {rents.map((r, i) => {
        const x = 30 + i * 58
        const h = Math.max(4, (r / top) * 112)
        return (
          <g key={i}>
            <rect x={x - 20} y={132 - h} width="40" height={h} rx="5" fill={i === 5 ? '#FFB829' : '#1B2C63'} />
            <text className="value" x={x} y={124 - h} textAnchor="middle">{n(r)}</text>
            <Houses level={i} x={x} y={188} />
            <text x={x} y="207" textAnchor="middle">{LEVELS[i]}</text>
          </g>
        )
      })}
      <path d="M4 132h342" stroke="#D9BFA0" strokeWidth="2" />
    </svg>
  )
}

/** Bậc thang thuê tăng theo vòng. */
function RoundChart() {
  const steps = [{ round: 1, factor: 1 }, ...[...RENT_STEPS].reverse()]
  const top = Math.max(...steps.map((s) => s.factor))
  return (
    <svg className="chart" viewBox="0 0 350 144" role="img" aria-label={steps.map((s) => `Từ vòng ${s.round} thuê nhân ${s.factor}`).join(', ')} data-testid="rules-rounds">
      {steps.map((s, i) => {
        const w = 342 / steps.length
        const h = (s.factor / top) * 88
        return (
          <g key={s.round}>
            <rect x={4 + i * w} y={114 - h} width={w - 3} height={h} fill={['#8CCB6B', '#FFD02E', '#FF8A1F', '#E23B3B'][i]} />
            <text className="value" x={4 + i * w + w / 2} y={106 - h} textAnchor="middle">×{n(s.factor)}</text>
            <text x={4 + i * w + w / 2} y="134" textAnchor="middle">Từ vòng {s.round}</text>
          </g>
        )
      })}
    </svg>
  )
}

const PIPS: Record<number, [number, number][]> = { 3: [[-6, -6], [0, 0], [6, 6]], 4: [[-6, -6], [6, -6], [-6, 6], [6, 6]] }
const Die = ({ face, x }: { face: 3 | 4; x: number }) => (
  <g transform={`translate(${x} 18)`}>
    <rect x="-14" y="-14" width="28" height="28" rx="7" fill="#fff" stroke="#2B2350" strokeWidth="2" />
    {PIPS[face]!.map(([px, py]) => <circle key={`${px}${py}`} cx={px} cy={py} r="2.700" fill="#2B2350" />)}
  </g>
)
const Dice = ({ faces }: { faces: [3 | 4, 3 | 4] }) => (
  <svg className="dice" viewBox="0 0 70 36" aria-hidden="true">
    <Die face={faces[0]} x={18} />
    <Die face={faces[1]} x={52} />
  </svg>
)

// ---------- Nội dung ----------

const Step = ({ title, children }: { title: string; children: ReactNode }) => (
  <li>
    <strong>{title}</strong>
    <span>{children}</span>
  </li>
)
const Kind = ({ mark, title, children }: { mark: Mark; title: string; children: ReactNode }) => (
  <li>
    <Icon mark={mark} />
    <p>
      <strong>{title}</strong> {children}
    </p>
  </li>
)
const Times = ({ value, children }: { value: string; children: ReactNode }) => (
  <li>
    <b>{value}</b>
    <span>{children}</span>
  </li>
)

const DECKS: { id: DeckId; title: string; about: string; mark: Mark }[] = [
  { id: 'hen-xui', title: 'Hên Xui', about: 'Phần lớn là được tiền', mark: 'luck' },
  { id: 'troi-oi', title: 'Trời Ơi', about: 'Phần lớn là mất tiền', mark: 'oops' },
]

const SECTIONS: { id: string; nav: string; title: string; body: () => ReactNode }[] = [
  {
    id: 'muc-tieu',
    nav: 'Mục tiêu',
    title: 'Làm sao để thắng?',
    body: () => (
      <>
        <p className="lead">Mua đất, xây nhà, thu tiền thuê. Ai cháy túi thì thành ma, người còn lại cuối cùng thắng.</p>
        <dl className="facts">
          <div><dt>Vốn đầu ván</dt><dd>{cr(START_CREDITS)}</dd></div>
          <div><dt>Lương mỗi vòng</dt><dd>{cr(SALARY)}</dd></div>
          <div><dt>Số người</dt><dd>2 đến 4</dd></div>
        </dl>
        <p>Trước ván, mỗi người tung một lần, ai cao điểm nhất đi trước. Người đi sau được thêm vốn để bù: mỗi bậc thêm {cr(LATER_SEAT_BONUS)}.</p>
      </>
    ),
  },
  {
    id: 'ban-choi',
    nav: 'Bàn chơi',
    title: 'Bàn 40 ô',
    body: () => (
      <>
        <BoardMap />
        <ul className="districts">
          {DISTRICTS.map((d) => (
            <li key={d} style={{ background: DISTRICT_COLOR[d], color: DISTRICT_INK[d] }}>{DISTRICT_NAME[d]}</li>
          ))}
        </ul>
        <ul className="kinds">
          <Kind mark="start" title={BOARD[0]!.name}>Đi qua hay dừng ở đây đều nhận {cr(SALARY)}.</Kind>
          <Kind mark="station" title="Bến xe">Mua được, giá {cr((BOARD[5] as { price: number }).price)}. Có càng nhiều bến, thuê càng cao.</Kind>
          <Kind mark="power" title="Công ty">Điện và nước, giá {cr((BOARD[12] as { price: number }).price)}. Thuê tính theo điểm xúc xắc.</Kind>
          <Kind mark="luck" title="Hên Xui">Úp {CARD_CHOICES} lá, bạn chọn một. Thường là tin vui.</Kind>
          <Kind mark="oops" title="Trời Ơi">Cũng chọn một trong {CARD_CHOICES} lá. Thường là tin buồn.</Kind>
          <Kind mark="fee" title="Mất tiền">{[4, 38].map((t) => `${BOARD[t]!.name} trả ${cr(feeOf(BOARD[t]!))}`).join(', ')}.</Kind>
          <Kind mark="fair" title={BOARD[FESTIVAL_TILE]!.name}>Chọn một ô đất của bạn để mở hội chợ, thuê ô đó gấp đôi.</Kind>
          <Kind mark="police" title={BOARD[TRANSFER_TILE]!.name}>Bị cai ngục dẫn ra {BOARD[SIGNAL_LOST_TILE]!.name}.</Kind>
          <Kind mark="jail" title={BOARD[SIGNAL_LOST_TILE]!.name}>Chỉ ghé ngang thì không sao, bị bắt mới phải ở lại.</Kind>
        </ul>
        <p>Vài lá bắt bạn chỉ mặt một người: đòi tiền, bắt nộp phạt hay rủ chia đôi hoá đơn. Người bị chỉ có bao nhiêu trả bấy nhiêu, không ai phá sản vì lá này.</p>
        <h3>Rồng giữa hồ</h3>
        <p>Vòng 1 rồng phun nước tặng mỗi nhà {cr(SPRAY_FIRST)}. Cứ {SPRAY_EVERY} vòng tặng một lần: vòng {SPRAY_EVERY} thêm {cr(SPRAY_FIRST)}, từ vòng {2 * SPRAY_EVERY} mỗi lần {cr(SPRAY_GIFT)}.</p>
        <p>Cứ {TRIBUTE_EVERY} vòng rồng đòi cống, ít hơn mức đang tặng một chút: vòng {TRIBUTE_EVERY} mỗi nhà {cr(tributeShare(TRIBUTE_EVERY))}, từ vòng {2 * TRIBUTE_EVERY} mỗi nhà {cr(tributeShare(2 * TRIBUTE_EVERY))}, bốn nhà là {cr(4 * tributeShare(2 * TRIBUTE_EVERY))}. Ai cũng chọn trong bụng: không góp, góp một phần hay góp hai phần, rồi lật cùng lúc.</p>
        <p>Tiền thuê nhân mấy thì rồng tặng và đòi nhân bấy nhiêu. Vòng {LAST_STEP.round} trở đi: tặng {cr(SPRAY_GIFT * LAST_STEP.factor)}, đòi {cr(tributeShare(LAST_STEP.round))} mỗi nhà.</p>
        <p>Đủ hay thiếu, rồng cũng giữ tiền đã góp. Thiếu thì người góp ít nhất phải trả đủ cả phần cống: cần {cr(4 * tributeShare(2 * TRIBUTE_EVERY))} mà góp chưa đủ thì người đó mất trọn {cr(4 * tributeShare(2 * TRIBUTE_EVERY))}. Túi không đủ một phần thì được miễn, không kịp chọn thì tính là góp đủ phần.</p>
        <h3>Vòng {SINK_ROUND}: đảo đổi hình</h3>
        <p>Vòng {ANGRY_ROUND} rồng nổi giận. Vòng {SINK_ROUND} chủ phòng chọn cho cả bàn: đảo chìm xuống biển, bay lên trời hay về làng ăn Tết. Quá 20 giây thì máy tự chọn.</p>
        <h3>Đảo chìm, vỡ bốn</h3>
        <p>Rồng từ trên trời lao xuống dìm cả đảo: nhà cao nhất của mỗi người mất một cấp, rồi đảo nổi lên thành bốn mảnh. Bốn khe thêm tám ô, bàn thành {BOARD.length + RIFTS.length} ô.</p>
        <ul>
          {RIFTS.map((r) => (
            <li key={r.id}>
              <b>{r.name}</b> (sau {tileName([5, 15, 25, 35][(r.id - BOARD.length) >> 1]!)}): {RIFT_RULES[r.power]}
            </li>
          ))}
        </ul>
        <p>Đứng ở khe lúc rồng thưởng hay đòi cống thì vẫn được, vẫn góp như mọi người, nhưng sóng đẩy lùi {PUSH_BACK} ô. Bị đẩy, bị thổi hay đổi chỗ thì đứng yên, không ai trả thuê.</p>
        <p>
          <b>Nước dâng:</b> từ vòng {FLOOD_ROUND}, mỗi lần rồng thưởng hay đòi cống thì một trong bốn mảnh bị ngập. Ai dừng ở mảnh đó khỏi trả thuê, tới lần rồng tới sau thì mảnh khác ngập. Vòng {EBB_ROUND} nước rút hẳn.
        </p>
        <h3>Đảo bay lên trời</h3>
        <p>Rồng kéo đảo qua cổng trời, nhà giữ nguyên. Bốn góc vỡ ra thêm tám ô mây, bàn thành {BOARD.length + RIFTS.length} ô. Trên trời không có bão và trộm.</p>
        <ul>
          {SKY_TILES.filter((t, i, all) => all.findIndex((x) => x.power === t.power) === i).map((t) => (
            <li key={t.id}>
              <b>{t.name}</b> ({t.kind === 'cloud' ? 'ô mây' : 'ô sen'}): {skyText(t.power).replace(/^./, (c) => c.toLowerCase())}
            </li>
          ))}
        </ul>
        <p>
          <b>Vòng sen:</b> {LOTUS_COUNT} ô quanh ổ rồng. Dừng ở bến xe thì được chọn lên. Ở đó không ai thu thuê; đi hết một vòng hay tung ra đôi thì xuống lại bến vừa lên.
        </p>
        <p>
          <b>Trứng rồng:</b> mỗi lần rồng thưởng hay đòi cống, trứng nứt một vết, đủ {EGG_CRACKS} vết thì nở. Từ đó rồng nhìn cạnh nào thì cạnh đó được chúc phúc: dừng ở nhà mình được {cr(BLESS_GIFT)}, vào nhà người khác chỉ trả nửa. Từ vòng {BLESS_END} rồng thôi chúc phúc.
        </p>
        <p>
          <b>Rồng con:</b> mỗi vòng ăn {cr(HATCHLING_FOOD)} của mỗi người. Từ vòng {GROWN_ROUND} nó lớn, thôi ăn, mỗi vòng đậu lên một nhà; ai vào nhà đó khỏi trả thuê.
        </p>
        <p>Giảm nửa không cộng dồn: chỗ đang giảm sẵn thì thẻ Nửa Thuê được giữ lại.</p>
        <h3>Về làng ăn Tết</h3>
        <p>Nhà giữ nguyên, bàn thành chữ U trước đình, vẫn {BOARD.length} ô. Đi hết chữ U thì qua đường trước đình về lại {BOARD[0]!.name}. Trên map này không có rồng, không trộm, không bão; vali dạt bờ thành cành lộc.</p>
        <ul>
          <li>
            <b>Vòng {LANTERN_ROUND}, {tetDay(LANTERN_ROUND).name}:</b> cả làng bắc lồng đèn, mỗi nhà góp {cr(LANTERN_GIFT)}.
          </li>
          <li>
            <b>Vòng {NEW_YEAR_ROUND}, giao thừa:</b> bắn pháo hoa, mỗi nhà được {cr(NEW_YEAR_GIFT)}.
          </li>
          <li>
            <b>Dâng lễ:</b> đi hết chữ U, nhận lương {cr(SALARY)} xong thì dâng lễ ở đình {cr(OFFERING)}.
          </li>
          <li>
            <b>Múa lân:</b> từ vòng {LION_FROM}, {tetDay(LION_FROM).name}, mỗi vòng lân tới một ô có nhà, chủ nhà mừng {cr(LION_GIFT)}.
          </li>
          <li>
            <b>Lì xì:</b> từ vòng {LION_FROM}, mỗi vòng một người bất kì được {cr(LUCKY_GIFT)}.
          </li>
        </ul>
        <p>Góp hay mừng mà không đủ thì có bao nhiêu đưa bấy nhiêu, không ai mang nợ.</p>
        <p>
          <b>Lịch:</b> {[21, 22, 23, 24, 25, 26, 27, 28, 30].map((r) => `vòng ${r} ${tetDay(r).name}`).join(', ')}.
        </p>
        <h3>Chuyện bất ngờ</h3>
        <ul>
          <li>
            <b>Tên trộm:</b> từ vòng {THIEF_FROM}, cứ hết vòng hắn chạy một quãng, móc {cr(THIEF_TAKE)} của mỗi quân trên đường. Dừng đúng ô hắn đứng là tóm được, lấy cả bao; hắn trốn biệt {THIEF_REST} vòng.
          </li>
          <li>
            <b>Vali dạt bờ:</b> sóng to đánh vali lên một ô. Ai đi tới hay đi ngang trước thì được mở: thường là tiền, nhân theo mức thuê của vòng; có khi là Thẻ thông hành, Vảy Rồng miễn một lần trả thuê, thùng gạch cho thêm một cấp nhà, hay xui trúng ổ kiến lửa.
          </li>
          <li>
            <b>Bão:</b> từ vòng {STORM_FROM}, có tin bão trước một vòng. Bão vào thì {STORM_HITS} ô nhà cao nhất cạnh đó mất một cấp.
          </li>
          <li>
            <b>Bà con thương:</b> lâu lâu người nghèo nhất xóm được dúi cho một lá Hên Xui có tiền.
          </li>
          <li>
            <b>Ma cháy túi:</b> cháy túi thì thành ma, mỗi vòng dời tới một ô để ám. Ai dừng ở ô đó hay ô sát bên thì rơi {cr(SCARE_TAKE)} cho người nghèo nhất; chính người nghèo nhất thì chỉ giật mình. Ma không tới được {BOARD[SIGNAL_LOST_TILE]!.name} và {BOARD[TRANSFER_TILE]!.name}. Bỏ cuộc thì không thành ma.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'mot-luot',
    nav: 'Một lượt',
    title: 'Một lượt chơi',
    body: () => (
      <>
        <ol className="flow">
          <Step title="Tung xúc xắc">Bấm nút vàng, hai viên tự lắc.</Step>
          <Step title="Đi">Quân đi đúng số điểm vừa ra.</Step>
          <Step title="Xử lý ô vừa đứng">Ô trống thì mua được, ô của bạn thì xây, ô người khác thì trả thuê.</Step>
          <Step title="Hết lượt">Tới người kế tiếp.</Step>
        </ol>
        <div className="double">
          <Dice faces={[4, 4]} />
          <div>
            <h3>Ra đôi thì được tung tiếp</h3>
            <p>Lần ra đôi đó mà vào nhà người khác thì khỏi trả thuê. Nhưng ra đôi ba lần liền là bị bắt.</p>
          </div>
        </div>
      </>
    ),
  },
  {
    id: 'mua-xay',
    nav: 'Mua và xây',
    title: 'Mua đất, xây nhà',
    body: () => (
      <>
        <p>Đứng ở ô chưa có chủ thì mua được, xây kèm luôn một nhà cũng được. Muốn xây thêm thì phải đi trúng lại ô của mình, mỗi lần tối đa {MAX_BUILD_PER_VISIT} cấp. Đủ 4 nhà thì cấp kế tiếp là khách sạn.</p>
        <figure>
          <figcaption>
            Tiền thuê {SAMPLE.name}, mua {cr(SAMPLE.price)}, xây mỗi cấp {cr(buildCostOf(SAMPLE.id))}
          </figcaption>
          <LevelChart />
        </figure>
        <h3>Mua lại đất của người khác</h3>
        <p>Trả thuê xong, nếu còn đủ tiền, bạn được mua lại luôn ô đó với giá gấp đôi số chủ đã bỏ ra. Ví dụ {SAMPLE.name} có 1 nhà: {cr(takeOverPrice(SAMPLE.id, 1))}. Khách sạn, bến xe và công ty thì không mua lại được.</p>
        <h3>Giao dịch</h3>
        <p>Tới lượt mình, bạn đổi đất và tiền với bất kỳ ai, miễn hai bên cùng đồng ý. Đất để sẵn nguyên giá, gồm cả tiền nhà; bấm − hay + ngay trên dòng đó để bớt, thêm, hoặc về 0 là tặng. Người được rủ có thể trả giá lại, qua lại tối đa {TRADE_COUNTERS} lần.</p>
      </>
    ),
  },
  {
    id: 'tien-thue',
    nav: 'Tiền thuê',
    title: 'Khi nào thuê tăng?',
    body: () => (
      <>
        <ul className="times">
          <Times value="×2">Chủ có đủ cả khu cùng màu, ô đó còn là đất trống</Times>
          <Times value="×2">Ô đang mở hội chợ</Times>
          <Times value="0">Bạn vừa ra đôi và còn được tung tiếp</Times>
        </ul>
        <h3>Bến xe</h3>
        <ol className="stations">
          {STATION_RENT.slice(1).map((r, i) => (
            <li key={r}><span>{i + 1} bến</span><b>{n(r)}</b></li>
          ))}
        </ol>
        <h3>Công ty</h3>
        <p>Có một công ty: {UTILITY_RENT[1]} lần điểm vừa tung. Có cả hai: {UTILITY_RENT[2]} lần.</p>
        <figure>
          <figcaption>Càng về cuối ván, mọi khoản thuê càng đắt</figcaption>
          <RoundChart />
        </figure>
      </>
    ),
  },
  {
    id: 'rut-the',
    nav: 'Rút thẻ',
    title: 'Hên Xui và Trời Ơi',
    body: () => (
      <div className="decks">
        {DECKS.map((d) => {
          const cards = Object.entries(CARDS).filter(([id]) => deckOf(id) === d.id)
          return (
            <section key={d.id} className={d.id}>
              <h3><Icon mark={d.mark} />{d.title}</h3>
              <p>{d.about}. Bộ này có {cards.length} lá:</p>
              <ul>
                {cards.map(([id, c]) => (
                  <li key={id}><strong>{c.name}</strong><span>{effectText(c.effect)}</span></li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    ),
  },
  {
    id: 'di-tu',
    nav: 'Đi tù',
    title: BOARD[SIGNAL_LOST_TILE]!.name,
    body: () => (
      <div className="inout">
        <section>
          <h3>Vì sao bị bắt</h3>
          <ul>
            <li>Dừng ở ô {BOARD[TRANSFER_TILE]!.name}</li>
            <li>Ra đôi ba lần liền</li>
            <li>Rút trúng lá Quên đóng cước</li>
          </ul>
        </section>
        <section>
          <h3>Cách ra</h3>
          <ul>
            <li>Trả {cr(SIGNAL_FEE)} trước khi tung</li>
            <li>Dùng {PASS_NAME}</li>
            <li>Tung ra đôi, có {MAX_SIGNAL_TRIES} lần thử. Trượt cả {MAX_SIGNAL_TRIES} thì trả {cr(SIGNAL_FEE)} rồi đi tiếp</li>
          </ul>
        </section>
      </div>
    ),
  },
  {
    id: 'vay-no',
    nav: 'Vay nợ',
    title: 'Kẹt tiền thì vay',
    body: () => (
      <>
        <h3>Vay bạn bè</h3>
        <p>
          Tới lượt mình, bấm Vay nợ rồi hỏi một người. Hai bên tự chốt số tiền, lãi {LOAN_RATES.join(', ')}% và hạn {LOAN_TERMS.join(', ')} vòng. Người kia gật thì tiền sang tay ngay, hoặc ra điều kiện khác.
        </p>
        <h3>Vay ngân hàng</h3>
        <p>
          Vay tối đa nửa giá trị nhà đất, không quá {cr(BANK_CAP)}. Từ vòng {FIRST_STEP.round}, mức trần này tăng theo tiền thuê, cao nhất {cr(bankCap(LAST_STEP.round))}. Lãi {BANK_RATE}%, trả sau {BANK_TERM} vòng, mỗi lần một khoản.
        </p>
        <h3>Lì xì</h3>
        <p>Bấm nút lời thoại, chọn Lì xì để cho ai đó {GIFT_AMOUNTS[0]} đến {cr(GIFT_AMOUNTS.at(-1)!)}, lúc nào cũng được. Người đang thiếu tiền nhận đủ là thoát.</p>
        <h3>Tới hạn</h3>
        <p>
          Đầu lượt, máy tự trừ cả gốc lẫn lãi. Chưa có tiền thì xin khất người cho vay được một lần, thêm {EXTRA_ROUNDS} vòng. Có ô làm tin mà không trả nổi thì ô đó về người cho vay, bạn chơi tiếp. Ngân hàng thì không cho khất, nên trước đó một vòng game nhắc bạn số phải trả. Ô đang làm tin vẫn thu thuê, nhưng không bán và không đổi được.
        </p>
      </>
    ),
  },
  {
    id: 'het-tien',
    nav: 'Hết tiền',
    title: 'Thiếu tiền thì sao?',
    body: () => (
      <>
        <ol className="flow">
          <Step title="Bán nhà">Nhận lại 2/3 tiền xây mỗi cấp, từ vòng {FIRST_STEP.round} nhận lại đủ.</Step>
          <Step title="Bán đất, bến xe, công ty">Nhận lại 2/3 giá mua, từ vòng {FIRST_STEP.round} nhận lại đủ. Ô thành vô chủ. Đất còn nhà thì phải bán nhà trước.</Step>
          <Step title="Đủ thì trả, chơi tiếp">Chưa bấm Trả thì chưa bán thật.</Step>
        </ol>
        <div className="broke">
          <h3>Bán hết vẫn thiếu là phá sản</h3>
          <p>Thiếu tiền thuê thì còn năn nỉ được chủ nhà một lần: họ lấy đủ, lấy nửa hay cho ghi nợ {OWED_RENT_TERM} vòng. Tới hạn trả ngân hàng mà thiếu thì còn một nhịp để vay bạn bè hoặc nhận lì xì. Không xong thì bạn rời ván. Nợ người chơi thì đất về tay họ, nợ ngân hàng thì đất thành vô chủ.</p>
        </div>
        <p className="example">
          Ví dụ {SAMPLE.name}: đất mua {cr(SAMPLE.price)} trước vòng {FIRST_STEP.round} bán được <b>{cr(landSaleValue(SAMPLE.id, 1))}</b>, nhà xây {cr(buildCostOf(SAMPLE.id))} bán được <b>{cr(houseSaleValue(SAMPLE.id, 1))}</b>.
        </p>
      </>
    ),
  },
  {
    id: 'bang-gia',
    nav: 'Bảng giá',
    title: 'Bảng giá các ô đất',
    body: () => (
      <>
        <p>Giá là tiền mua đất. Các cột sau là tiền thuê: đất trống, 1 đến 4 nhà, KS là khách sạn.</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Ô</th>
              <th scope="col">Giá</th>
              {['Đất', '1', '2', '3', '4', 'KS'].map((h) => <th key={h} scope="col">{h}</th>)}
            </tr>
          </thead>
          {DISTRICTS.map((d) => (
            <tbody key={d}>
              <tr className="group" style={{ background: DISTRICT_COLOR[d], color: DISTRICT_INK[d] }}>
                <th scope="rowgroup" colSpan={8}>{DISTRICT_NAME[d]}, xây {BUILD_COST[d]} mỗi cấp</th>
              </tr>
              {lotsIn(d).map((t) => (
                <tr key={t.id} data-testid="rules-lot">
                  <th scope="row">{t.name}</th>
                  <td>{n(t.price)}</td>
                  {[t.rent, ...t.houseRent].map((r, i) => <td key={i}>{n(r)}</td>)}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </>
    ),
  },
]

/** Nút Luật chơi và màn đọc luật phủ kín màn hình (CN-25/AC-21). Mọi con số lấy từ `packages/rules`. */
export function RulesButton({ className }: { className: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const show = () => {
    setOpen(true)
    dialog.current?.showModal()
  }
  return (
    <>
      <button type="button" className={className} onClick={show} data-testid="rules">
        Luật chơi
      </button>
      {/* Đưa ra ngoài khung của màn đang mở, để không bị phóng theo `--k` hai lần. */}
      {createPortal(
        <dialog ref={dialog} className="rules" aria-labelledby="ten-luat" onClose={() => setOpen(false)} data-testid="rules-dialog">
          {open && (
            <>
              <header>
                <h1 id="ten-luat">Luật chơi</h1>
                <button type="button" onClick={() => dialog.current?.close()} data-testid="rules-close">
                  Đóng
                </button>
              </header>
              <nav aria-label="Mục luật">
                {SECTIONS.map((s) => (
                  <button key={s.id} type="button" onClick={() => dialog.current?.querySelector(`#luat-${s.id}`)?.scrollIntoView()}>
                    {s.nav}
                  </button>
                ))}
              </nav>
              <div className="pages">
                {SECTIONS.map((s) => (
                  <section key={s.id} id={`luat-${s.id}`} className="page">
                    <h2>{s.title}</h2>
                    {s.body()}
                  </section>
                ))}
              </div>
            </>
          )}
        </dialog>,
        document.body,
      )}
    </>
  )
}
