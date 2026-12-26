import { useState, type PointerEvent } from 'react'
import { CHARACTERS, MIN_PLAYERS, canStart, holdsFirmly, hostOf } from '@benden/rules'
import type { GameSnapshot } from '@benden/protocol'
import { characterName, characterStyle } from './characters'
import { JoinByCode } from './Home'
import { LivingFigure, Portrait } from './Portrait'
import { RulesButton } from './Rules'

const SEATS = 4

/** Nghiêng các lớp của nhân vật theo tay hay chuột; ghi thẳng vào biến CSS cho khỏi vẽ lại React. */
function lean(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', String((e.clientX - r.left) / r.width - 0.5))
  e.currentTarget.style.setProperty('--y', String((e.clientY - r.top) / r.height - 0.5))
}

/** Phòng chờ (CN-20): ghế, nhân vật, Sẵn sàng. Mọi người khác sẵn sàng thì chủ phòng bấm Vào game. */
export function Lobby({
  snapshot,
  me,
  online,
  reduced,
  portrait,
  inviteLink,
  code,
  small,
  onPick,
  onReady,
  onStart,
  onLeave,
  onHop,
}: {
  snapshot: GameSnapshot
  me: string | null
  online: boolean
  reduced: boolean
  /** Điện thoại dọc: một nhân vật lớn và bốn ô chọn; còn lại bốn cột */
  portrait: boolean
  inviteLink: string
  /** Mã 5 số để bạn nhập ở màn đầu; rỗng là phòng cũ mang mã dài */
  code: string
  /** Đang đo hiệu năng: thu về dải đáy cho thấy bàn */
  small: boolean
  onPick: (character: string) => void
  onReady: (ready: boolean) => void
  onStart: () => void
  onLeave: () => void
  /** Sang phòng mang mã này; trả câu lỗi nếu không vào được, lúc đó vẫn ngồi phòng này */
  onHop: (code: string) => Promise<string | null>
}) {
  const [hopping, setHopping] = useState(false)
  const [hopError, setHopError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const seats = Object.entries(snapshot.players)
  const mine = me ? snapshot.players[me] : undefined
  const host = hostOf(Object.keys(snapshot.players))
  const isHost = !!mine && me === host
  const startable = canStart(seats.map(([, p]) => p))
  const ready = seats.filter(([id, p]) => id !== host && p.ready).length
  const chosen = characterStyle(mine?.character ?? 'kinh')

  const people = CHARACTERS.map((c) => {
    const holder = seats.find(([, p]) => p.character === c.id)
    // Người ta mới được gán sẵn thì vẫn lấy được, hai bên đổi cho nhau.
    const taken = !!holder && holder[0] !== me && holdsFirmly(holder[1])
    return {
      id: c.id,
      style: characterStyle(c.id),
      on: mine?.character === c.id,
      disabled: !online || !mine || taken || mine.ready,
      who: !holder ? 'Còn trống' : holder[0] === me ? 'Bạn' : holder[1].name,
      taken,
      host: !!holder && holder[0] === host,
      done: !!holder?.[1].ready,
    }
  })

  const invite = async () => {
    // Điện thoại có bảng chia sẻ của máy; không thì chép vào bộ nhớ tạm.
    if (portrait && navigator.share) return navigator.share({ title: 'Cháy Túi', text: code ? `Vào cháy túi chung cho vui, mã phòng ${code}` : 'Vào cháy túi chung cho vui', url: inviteLink }).catch(() => {})
    await navigator.clipboard?.writeText(inviteLink).then(() => setCopied(true), () => {})
  }
  const inviteButton = (className: string) => (
    <button className={className} onClick={() => void invite()} data-testid="copy-invite">
      {copied ? 'Đã chép link' : portrait ? 'Mời bạn' : 'Chép link mời'}
    </button>
  )

  const hop = (next: string) => {
    setHopping(true)
    setHopError(null)
    void onHop(next).then((error) => {
      setHopError(error)
      setHopping(!error)
    })
  }
  const roomCode = (
    <div className="room-code">
      {code && (
        <p>
          Mã phòng <b data-testid="room-code">{code}</b>
        </p>
      )}
      <JoinByCode current={code} busy={hopping} onJoin={hop} />
      {hopError && (
        <p className="error" role="alert" data-testid="hop-error">
          {hopError}
        </p>
      )}
    </div>
  )

  return (
    <div className={`lobby${portrait ? ' tall' : ''}${reduced ? ' still' : ''}${small ? ' small' : ''}`} style={{ background: chosen.back, color: chosen.ink }} onPointerMove={reduced ? undefined : lean}>
      {/* Ai đang ngồi ghế nào, cho trình đọc màn hình; mắt thường thấy ở các ô nhân vật. */}
      <ul className="sr" data-testid="players">
        {seats.map(([id, p]) => (
          <li key={id} data-testid="player">
            <Portrait character={p.character} mood={p.ready ? 'turn' : 'idle'} size={1} />
            {p.name}
            {id === me ? ' (bạn)' : ''}
            {id === host ? ' (chủ phòng)' : ''} · {characterName(p.character)} · {!p.connected ? 'Mất kết nối' : p.ready || id === host ? 'Sẵn sàng' : 'Chưa sẵn sàng'}
          </li>
        ))}
        {Array.from({ length: SEATS - seats.length }, (_, i) => (
          <li key={i} data-testid="empty-seat">
            Ghế trống
          </li>
        ))}
      </ul>

      {portrait ? (
        <>
          <span className="disc" style={{ background: chosen.disc }} aria-hidden="true" />
          <header>
            <div>
              <h1 data-testid="chosen-name">{chosen.nick}</h1>
              <p>{chosen.about}</p>
            </div>
            <div className="invite">
              {inviteButton('pill')}
              {roomCode}
              <RulesButton className="pill" />
            </div>
          </header>
          <LivingFigure key={chosen.id} character={chosen.id} />
        </>
      ) : (
        <div className="columns">
          {people.map((p) => (
            <button key={p.id} className="column" data-testid={`pick-${p.id}`} aria-pressed={p.on} disabled={p.disabled} style={{ background: p.style.back, color: p.style.ink }} onClick={() => onPick(p.id)}>
              <span className="disc" style={{ background: p.style.disc }} aria-hidden="true" />
              <LivingFigure character={p.id} />
              <span className="title">
                <strong>{p.style.nick}</strong>
                <span>{p.style.about}</span>
              </span>
              {p.who !== 'Còn trống' && (
                <span className={p.on ? 'tag own' : 'tag'}>
                  {p.on ? 'Bạn chọn' : p.taken ? `${p.who} đã chọn` : `${p.who} chưa chọn`}
                  {p.host ? ', chủ phòng' : p.done ? ', sẵn sàng' : ''}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="dock">
        {portrait && (
          <div className="picks">
            {people.map((p) => (
              <button key={p.id} data-testid={`pick-${p.id}`} aria-pressed={p.on} disabled={p.disabled} onClick={() => onPick(p.id)}>
                <span className="ring">
                  <Portrait character={p.id} mood={p.done ? 'collect' : p.on ? 'turn' : 'idle'} size={70} />
                </span>
                <strong>{characterName(p.id)}</strong>
                <span className="who">
                  {p.host && (
                    <svg viewBox="0 0 20 16" role="img" aria-label="Chủ phòng">
                      <path d="M2 14.5 1 4l5 3.5L10 1l4 6.5L19 4l-1 10.5Z" />
                    </svg>
                  )}
                  {p.done ? `✓ ${p.who}` : p.who}
                </span>
              </button>
            ))}
          </div>
        )}
        <div className="about">
          <h2>Phòng chờ cháy túi</h2>
          <p data-testid="lobby-hint">
            {seats.length < MIN_PLAYERS
              ? `Chờ thêm người (cần ít nhất ${MIN_PLAYERS})`
              : !startable
                ? `Chờ mọi người sẵn sàng (${ready}/${seats.length - 1})`
                : isHost
                  ? 'Đủ người rồi, bạn bấm Vào game'
                  : `Chờ ${snapshot.players[host]?.name} vào game`}
          </p>
          <button className="plain" data-testid="go-home" onClick={onLeave}>
            Về màn đầu
          </button>
        </div>
        {!portrait && roomCode}
        {!portrait && <RulesButton className="soft" />}
        {!portrait && inviteButton('soft')}
        {isHost && (
          <button className="primary go" disabled={!online || !startable} onClick={onStart} data-testid="start-game">
            Vào game
          </button>
        )}
        {mine && !isHost && (
          <button className={mine.ready ? 'soft go' : 'primary go'} disabled={!online} onClick={() => onReady(!mine.ready)} data-testid="ready">
            {mine.ready ? 'Bỏ sẵn sàng' : 'Sẵn sàng'}
          </button>
        )}
      </div>
    </div>
  )
}
