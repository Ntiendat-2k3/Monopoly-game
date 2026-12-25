import { useEffect, useState } from 'react'
import { HOTEL_LEVEL, awardTitles, netWorth, ranking } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { characterStyle } from './characters'
import { QUOTES } from './lines'
import { Figure, Portrait } from './Portrait'
import type { VoiceMode } from './settings'
import { shareEnd } from './shareEnd'
import { say } from './talk'
import { titleText } from './voice'

export type EndRow = { id: string; name: string; character: string; mine: boolean; worth: number; lands: number; hotels: number; round: number; out: string; title: string; why: string }

const OUT = { '': 'Cháy túi', bankrupt: 'Cháy túi', surrender: 'Bỏ cuộc', removed: 'Rời ván' }

export function endRows(s: GameSnapshot, me: string | null): EndRow[] {
  const rank = ranking(s.players)
  const titles = awardTitles(rank, s.players)
  return rank.map((id) => {
    const p = s.players[id]!
    const mine = Object.keys(s.owners).filter((tile) => s.owners[tile] === id)
    return {
      id,
      name: p.name,
      character: p.character,
      mine: id === me,
      worth: netWorth(id, p.credits, s.owners, s.levels),
      lands: mine.length,
      hotels: mine.filter((tile) => s.levels[tile] === HOTEL_LEVEL).length,
      round: p.outRound,
      out: OUT[p.outBy],
      ...titleText(titles[id]!),
    }
  })
}

export const money = (n: number) => n.toLocaleString('vi-VN')

/** Màn kết thúc ván (YC-113): ai thắng, thứ hạng, tổng tài sản, danh hiệu. `rows` xếp sẵn từ nhất tới bét. */
export function EndScreen({ rows, round, voice, online, onAgain, onHome }: { rows: EndRow[]; round: number; voice: VoiceMode; online: boolean; onAgain: () => void; onHome: () => void }) {
  const [first] = rows
  const [saving, setSaving] = useState<'' | 'busy' | 'failed'>('')
  const share = () => {
    setSaving('busy')
    void shareEnd(rows, round).then(() => setSaving(''), () => setSaving('failed'))
  }
  // Người thắng nói câu cửa miệng đang hiện trên màn hình; ngồi cạnh nhau thì chỉ máy của người đó phát.
  const aloud = voice === 'far' || (voice === 'near' && !!first?.mine)
  const winner = first && characterStyle(first.character).id
  useEffect(() => {
    if (aloud && winner) void say([{ who: winner, id: 'quote' }])
  }, [aloud, winner])
  if (!first) return null
  const style = characterStyle(first.character)
  return (
    <section className={style.ink === '#fff' ? 'end' : 'end dark'} style={{ background: style.back, color: style.ink }} aria-label="Kết quả ván" data-testid="end">
      <span className="disc" style={{ background: style.disc }} aria-hidden="true" />
      <header>
        <p>Hết ván sau {round} vòng</p>
        <h1 data-testid="winner">{first.mine ? 'Bạn thắng!' : `${first.name} thắng!`}</h1>
        <p className="quote">{QUOTES[style.id]}</p>
      </header>
      <div className="star">
        <Figure character={first.character} mood="win" />
      </div>
      <div className="dock">
        <ol>
          {rows.map((r, i) => (
            <li key={r.id} data-testid="end-row" className={i === 0 ? 'top' : undefined}>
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
                    <strong className="out">{r.out}</strong>
                    {r.round > 0 && <small>vòng {r.round}</small>}
                  </>
                )}
              </span>
            </li>
          ))}
        </ol>
        <div className="go">
          <button className="share" onClick={share} disabled={saving === 'busy'} data-testid="share-end">{saving === 'failed' ? 'Thử lại' : 'Khoe ảnh'}</button>
          <button className="primary" onClick={onAgain} disabled={!online} data-testid="new-game">Chơi ván mới</button>
        </div>
        <button className="plain" onClick={onHome} data-testid="end-home">Về màn đầu</button>
      </div>
    </section>
  )
}
