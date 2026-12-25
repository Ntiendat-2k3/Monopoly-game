import { characterStyle } from './characters'
import { Figure, Portrait } from './Portrait'

export type EndRow = { id: string; name: string; character: string; mine: boolean; worth: number; lands: number; hotels: number; out: number; title: string; why: string }

const money = (n: number) => n.toLocaleString('vi-VN')

/** Màn kết thúc ván (YC-113): ai thắng, thứ hạng, tổng tài sản, danh hiệu. `rows` xếp sẵn từ nhất tới bét. */
export function EndScreen({ rows, round, onShare, onAgain, onHome }: { rows: EndRow[]; round: number; onShare: () => void; onAgain: () => void; onHome: () => void }) {
  const [first] = rows
  if (!first) return null
  const style = characterStyle(first.character)
  return (
    <section className="end" style={{ background: style.back, color: style.ink }} aria-label="Kết quả ván" data-testid="end">
      <span className="disc" style={{ background: style.disc }} aria-hidden="true" />
      <header>
        <p>Hết ván sau {round} vòng</p>
        <h1 data-testid="winner">{first.mine ? 'Bạn thắng!' : `${first.name} thắng!`}</h1>
        <p className="quote">{style.quote}</p>
      </header>
      <Figure character={first.character} mood="win" className="star" />
      <div className="dock">
        <ol>
          {rows.map((r, i) => (
            <li key={r.id} className={i === 0 ? 'top' : undefined}>
              <b className="rank">{i + 1}</b>
              <Portrait character={r.character} mood={i === 0 ? 'win' : 'trouble'} size={48} />
              <span className="who">
                <strong>{r.mine ? 'Bạn' : r.name}</strong>
                <em>{r.title}</em>
                <small>{r.why}</small>
              </span>
              <span className="worth">
                {i === 0 ? (
                  <>
                    <strong>{money(r.worth)}</strong>
                    <small>{r.lands} đất, {r.hotels} khách sạn</small>
                  </>
                ) : (
                  <>
                    <strong className="out">Cháy túi</strong>
                    <small>vòng {r.out}</small>
                  </>
                )}
              </span>
            </li>
          ))}
        </ol>
        <div className="go">
          <button className="share" onClick={onShare} data-testid="share-end">Khoe ảnh</button>
          <button className="primary" onClick={onAgain} data-testid="new-game">Chơi ván mới</button>
        </div>
        <button className="plain" onClick={onHome} data-testid="end-home">Về màn đầu</button>
      </div>
    </section>
  )
}
