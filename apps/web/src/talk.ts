import { useEffect, useRef } from 'react'
import type { GameSnapshot } from '@benden/protocol'
import { characterStyle } from './characters'
import type { VoiceMode } from './settings'
import { audio } from './sound'

/**
 * Tiếng nói của nhân vật (YC-92): phát tệp đã thu sẵn, tìm theo người nói và tên câu trong `lines.ts`.
 * Thiếu tệp, chưa chạm trang, mạng chậm hay lỗi giải mã thì im lặng, chữ vẫn hiện (BR-12).
 */

/** `./assets/giong/<người>/<câu>.<mã nội dung>.mp3`, script thu giọng ghi ra. */
const files = import.meta.glob<string>('./assets/giong/*/*.mp3', { query: '?url', import: 'default', eager: true })
const CLIPS = new Map(Object.entries(files).map(([path, url]) => [path.replace('./assets/giong/', '').replace(/\.\w+\.mp3$/, ''), url]))

/** Tải lâu hơn chừng này thì chuyện đã qua, thôi không nói nữa. */
const LATE_MS = 2500
const KEEP = 12
const loaded = new Map<string, Promise<AudioBuffer>>()

function load(ctx: AudioContext, url: string) {
  let clip = loaded.get(url)
  if (clip) loaded.delete(url)
  else {
    clip = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((data) => ctx.decodeAudioData(data))
    clip.catch(() => loaded.delete(url))
  }
  // Câu vừa dùng nằm cuối, câu lâu không dùng bị bỏ trước.
  loaded.set(url, clip)
  if (loaded.size > KEEP) loaded.delete(loaded.keys().next().value!)
  return clip
}

let turn = 0
let playing: AudioBufferSourceNode[] = []
/** Đang nói tới lúc nào, theo giờ của đầu phát. */
let busyUntil = 0

/** Ngừng nói ngay. */
export function hush() {
  turn++
  for (const source of playing) {
    try {
      source.stop()
    } catch {
      // Chưa kịp phát.
    }
  }
  playing = []
  busyUntil = 0
}

/** Nói lần lượt các câu, cắt câu đang nói dở; `minor` là câu lặt vặt, đang có người nói thì thôi. */
export async function say(lines: readonly { who: string; id: string }[], minor = false) {
  const ctx = audio()
  const urls = lines.flatMap((l) => CLIPS.get(`${l.who}/${l.id}`) ?? [])
  if (!ctx || document.hidden || (minor && ctx.currentTime < busyUntil)) return
  hush()
  if (urls.length === 0) return
  const mine = turn
  // Đang tải cũng tính là đang nói, để câu lặt vặt khỏi chen vào.
  busyUntil = ctx.currentTime + LATE_MS / 1000
  const asked = performance.now()
  try {
    const clips = await Promise.all(urls.map((url) => load(ctx, url)))
    if (mine !== turn || document.hidden || performance.now() - asked > LATE_MS) return
    let at = ctx.currentTime + 0.02
    for (const buffer of clips) {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      source.start(at)
      playing.push(source)
      at += buffer.duration + 0.15
    }
    busyUntil = at
  } catch {
    // Không tải hay giải mã được.
    if (mine === turn) busyUntil = 0
  }
}

/** Câu lặp lại mỗi lượt: không cắt ngang câu đang nói. */
const MINOR: ReadonlySet<string> = new Set(['roll', 'toss', 'open', 'end', 'wait'])
let last = ''

/** Nói câu của nhân vật mình, mỗi việc một lần dù màn hình vẽ lại; `aloud` sai thì chỉ ghi nhớ là đã qua. */
export function sayOnce(line: { who: string; id: string; kind: string; key: string }, aloud: boolean) {
  const key = `${line.kind}|${line.key}`
  if (key === last) return
  last = key
  if (aloud) void say([line], MINOR.has(line.kind))
}

/** Có người vừa trêu thì nghe giọng của người đó (YC-109); ngồi cạnh nhau thì chỉ máy của người trêu phát. */
export function useTaunts(said: Record<string, { line: number; at: number }>, snapshot: GameSnapshot | null, me: string | null, mode: VoiceMode) {
  const heard = useRef(0)
  useEffect(() => {
    const [seat, last] = Object.entries(said).reduce<[string, { line: number; at: number }]>((a, b) => (b[1].at > a[1].at ? b : a), ['', { line: 0, at: 0 }])
    if (last.at <= heard.current) return
    heard.current = last.at
    const character = snapshot?.players[seat]?.character
    if (character && (mode === 'far' || (mode === 'near' && seat === me))) void say([{ who: characterStyle(character).id, id: `taunt-${last.line}` }])
  }, [said, snapshot, me, mode])
}
