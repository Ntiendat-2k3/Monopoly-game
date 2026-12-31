import { EMERGE, SWIRL } from './board/lake'
import { COVER_MS, type Cue, type Sound } from './board/motion'
import { CRASH_SECONDS, SURF_SECONDS } from './board/surf'
import fireworkUrl from './assets/am-thanh/phao-hoa.mp3?url'
import roarUrl from './assets/am-thanh/rong-gam.mp3?url'

/** Âm thanh tổng hợp bằng Web Audio, riêng tiếng rồng gầm và pháo hoa là tiếng thu (BR-CN19-02, YC-158). Mọi lỗi đều bỏ qua: không có tiếng thì ván vẫn chơi (BR-12). */

let context: AudioContext | null = null
/** Đầu ra của tiếng dài đang phát (xóc cốc, còi xe), để lần sau hay nút tắt tiếng cắt phần còn lại. */
let rolling: GainNode | null = null
/** Tiếng sóng đang phát: không bị lần xóc cắt ngang, chỉ nút tắt tiếng cắt. */
let waving: GainNode | null = null

/** Các tiếng của cảnh rồng: hẹn giờ trước cả chục giây, rồng bỏ đi giữa chừng thì phải cắt (CN-32/AC-18). */
let dragon: GainNode | null = null
const DRAGON: ReadonlySet<Sound> = new Set(['erupt', 'roar', 'splash', 'slap', 'dive', 'drum', 'drums', 'firework'])
/** Rồng thôi diễn: không gầm suông. */
export function hushDragon() {
  dragon?.disconnect()
  dragon = null
}

/** Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm trang hay gõ phím. */
function unlock() {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
    for (const name of wanted) void load(context, name)
  } catch {
    // Không có Web Audio.
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  // Chuyển sang tab khác thì ở đó không nghe rồng của tab này gầm.
  document.addEventListener('visibilitychange', () => document.hidden && hushDragon())
}

/** Tiếng thu: tệp nào, phát to bao nhiêu. Tiếng thu vốn rất to: hạ xuống cho ngang tiếng tổng hợp. */
const RECORDINGS = { roar: { url: roarUrl, volume: 0.6 }, firework: { url: fireworkUrl, volume: 0.6 } } as const
type Recording = keyof typeof RECORDINGS
/** Tải từ lần chạm đầu tiên; pháo hoa chỉ tải khi ván sắp có Tết. */
const wanted = new Set<Recording>(['roar'])
const recorded = new Map<Recording, AudioBuffer>()
const loading = new Set<Recording>()
async function load(ctx: BaseAudioContext, name: Recording) {
  if (recorded.has(name) || loading.has(name)) return
  loading.add(name)
  try {
    const answer = await fetch(RECORDINGS[name].url)
    if (answer.ok) recorded.set(name, await ctx.decodeAudioData(await answer.arrayBuffer()))
  } catch {
    // Mất mạng hay máy không đọc được MP3.
  }
  // Lần chạm sau thử lại.
  loading.delete(name)
}
/** Sắp cần tiếng thu này: tải trước. */
export function want(name: Recording) {
  wanted.add(name)
  if (context) void load(context, name)
}
/** Phát tiếng thu; chưa tải xong hay lỗi thì trả `false`, nơi gọi dùng tiếng tổng hợp. */
function replay(ctx: BaseAudioContext, out: AudioNode, name: Recording, at: number): boolean {
  const buffer = recorded.get(name)
  if (!buffer) return false
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()
  source.buffer = buffer
  gain.gain.value = RECORDINGS[name].volume
  source.connect(gain).connect(out)
  source.start(at)
  return true
}

/** Đầu phát đã được phép kêu, dùng chung với tiếng nói; chưa được thì null. */
export const audio = () => (context?.state === 'running' ? context : null)

function tone(ctx: BaseAudioContext, out: AudioNode, at: number, from: number, to: number, seconds: number, type: OscillatorType, volume: number) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + seconds)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + seconds + 0.02)
}

const KNOCK_SECONDS = 0.05
const noises = new WeakMap<BaseAudioContext, AudioBuffer>()
/** Mẩu nhiễu tắt dần, tạo một lần cho mỗi đầu phát rồi dùng lại. */
function noise(ctx: BaseAudioContext) {
  let buffer = noises.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * KNOCK_SECONDS), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
    noises.set(ctx, buffer)
  }
  return buffer
}

/** Dùi nện mặt trống: tiếng trầm tụt nhanh, kèm tiếng da đanh lúc chạm. */
function boom(ctx: BaseAudioContext, out: AudioNode, at: number, pitch: number, volume: number) {
  tone(ctx, out, at, pitch * 1.7, pitch * 0.6, 0.42, 'sine', volume)
  knock(ctx, out, at, 900, volume * 0.5)
}

/** Tiếng gõ khô: nhiễu qua lọc dải, tắt nhanh. */
function knock(ctx: BaseAudioContext, out: AudioNode, at: number, frequency: number, volume: number) {
  const source = ctx.createBufferSource()
  source.buffer = noise(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  filter.Q.value = 1.5
  const gain = ctx.createGain()
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(out)
  source.start(at)
}

/** Còi hú lên xuống liên tục, xe đi xa dần thì nhỏ dần. */
function siren(ctx: BaseAudioContext, out: AudioNode, at: number, seconds: number) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(620, at)
  // Nửa vòng hú vừa khít quãng đường: không đứt giữa chừng.
  const half = seconds / Math.max(2, Math.round(seconds / 0.42))
  for (let i = 1; i * half <= seconds + 0.001; i++) osc.frequency.linearRampToValueAtTime(i % 2 ? 1240 : 620, at + i * half)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.2, at + 0.08)
  gain.gain.setValueAtTime(0.2, at + seconds * 0.6)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + seconds + 0.02)
}

/** Cánh quạt trực thăng: phành phạch đều, tới gần thì to, bay đi thì nhỏ dần. */
function chopper(ctx: BaseAudioContext, out: AudioNode, at: number, seconds: number) {
  const near = ctx.createGain()
  near.gain.setValueAtTime(0.05, at)
  near.gain.linearRampToValueAtTime(1, at + 0.8)
  near.gain.setValueAtTime(1, at + seconds - 0.9)
  near.gain.linearRampToValueAtTime(0.03, at + seconds)
  near.connect(out)
  for (let s = 0; s < seconds - 0.08; s += 0.085) {
    rush(ctx, near, at + s, 0.075, 420, 120, 0.5)
    tone(ctx, near, at + s, 92, 58, 0.07, 'triangle', 0.3)
  }
}

/** Tiếng ào của nước hay hơi thở: nhiễu qua lọc dải trượt từ `from` tới `to`. */
function rush(ctx: BaseAudioContext, out: AudioNode, at: number, seconds: number, from: number, to: number, volume: number) {
  const source = ctx.createBufferSource()
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 0.8
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + seconds)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + seconds * 0.2)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  source.connect(filter).connect(gain).connect(out)
  source.start(at)
}

/** Một quả pháo hoa tổng hợp: rít lên trời, nổ trầm, rồi lách tách tàn. */
function burst(ctx: BaseAudioContext, out: AudioNode, at: number) {
  tone(ctx, out, at - 0.45 > ctx.currentTime ? at - 0.45 : at, 700, 1900, 0.4, 'sine', 0.05)
  tone(ctx, out, at, 130, 38, 0.7, 'sine', 0.5)
  rush(ctx, out, at, 1, 1100, 150, 0.42)
  for (let i = 0; i < 9; i++) knock(ctx, out, at + 0.35 + i * 0.075 + (i % 3) * 0.02, 2600 + ((i * 5) % 4) * 500, 0.16)
}

/** Rồng gầm khi chưa có tiếng thu: ba giọng trầm rung cổ họng, qua lọc mở ra rồi khép lại, kèm hơi thở và tiếng nước. */
function roar(ctx: BaseAudioContext, out: AudioNode, at: number, seconds: number) {
  const throat = ctx.createBiquadFilter()
  throat.type = 'lowpass'
  throat.Q.value = 3
  throat.frequency.setValueAtTime(180, at)
  throat.frequency.exponentialRampToValueAtTime(1100, at + seconds * 0.3)
  throat.frequency.exponentialRampToValueAtTime(140, at + seconds)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.12, at + 0.35)
  gain.gain.setValueAtTime(0.12, at + seconds * 0.55)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  const shake = ctx.createOscillator()
  const depth = ctx.createGain()
  shake.frequency.setValueAtTime(31, at)
  shake.frequency.linearRampToValueAtTime(17, at + seconds)
  depth.gain.value = 0.05
  shake.connect(depth).connect(gain.gain)
  throat.connect(gain).connect(out)
  const voices = [1, 1.51, 2.03].map((k) => {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(58 * k, at)
    osc.frequency.exponentialRampToValueAtTime(96 * k, at + seconds * 0.3)
    osc.frequency.exponentialRampToValueAtTime(44 * k, at + seconds)
    osc.connect(throat)
    return osc
  })
  for (const osc of [shake, ...voices]) {
    osc.start(at)
    osc.stop(at + seconds + 0.02)
  }
  rush(ctx, out, at + 0.2, seconds - 0.2, 420, 1500, 0.12)
}

/** Sóng to vỗ bờ: ầm ì từ xa dâng tới, đổ ầm một tiếng lúc chạm bờ (`CRASH_SECONDS`), rồi rì rào rút trên cát. */
function wave(ctx: BaseAudioContext, out: AudioNode, at: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * SURF_SECONDS), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const hit = at + CRASH_SECONDS
  const end = at + SURF_SECONDS
  /** Một lớp nhiễu: loại lọc, các mốc [giây, tần số], các mốc [giây, độ to]. */
  const layer = (type: BiquadFilterType, tones: readonly (readonly [number, number])[], levels: readonly (readonly [number, number])[]) => {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.Q.value = 0.5
    filter.frequency.setValueAtTime(tones[0]![1], at)
    for (const [t, f] of tones.slice(1)) filter.frequency.exponentialRampToValueAtTime(f, t)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    for (const [t, v] of levels) gain.gain.exponentialRampToValueAtTime(v, t)
    source.connect(filter).connect(gain).connect(out)
    source.start(at)
  }
  layer('lowpass', [[at, 130], [hit, 520], [end, 110]], [[at + 0.7, 0.12], [hit - 0.5, 0.4], [hit + 0.08, 1.1], [hit + 1.2, 0.25], [end, 0.0001]])
  layer('bandpass', [[at, 380], [hit, 1300], [end, 700]], [[at + 0.9, 0.03], [hit - 0.4, 0.12], [hit + 0.06, 0.75], [hit + 0.9, 0.24], [end, 0.0001]])
  layer('highpass', [[at, 2600], [end, 4200]], [[hit - 0.1, 0.012], [hit + 0.35, 0.11], [hit + 2.2, 0.05], [end, 0.0001]])
}

/** Xếp lịch một tiếng vào lúc `at` (giây của `ctx`); `seconds` là độ dài của còi xe, của lúc xóc. */
export function schedule(ctx: BaseAudioContext, out: AudioNode, sound: Sound, at: number, seconds = 3) {
  switch (sound) {
    case 'roll':
      // Cốc úp xuống đĩa, xúc xắc lạch cạch bên trong, rồi tiếng mở cốc (khớp COVER_MS).
      knock(ctx, out, at + COVER_MS / 1000, 700, 0.9)
      for (let i = 0, s = COVER_MS / 1000 + 0.1; s < seconds - 0.12; i++, s += 0.075 + (i % 3) * 0.022) knock(ctx, out, at + s, 1500 + ((i * 7) % 5) * 330, 0.42 + (i % 4) * 0.1)
      tone(ctx, out, at + seconds, 420, 880, 0.2, 'triangle', 0.2)
      break
    case 'siren':
      siren(ctx, out, at, seconds)
      break
    case 'chopper':
      chopper(ctx, out, at, seconds)
      break
    case 'turn':
      ;[659, 880, 1175].forEach((f, i) => tone(ctx, out, at + i * 0.12, f, f, 0.3, 'triangle', 0.34))
      break
    case 'step':
      tone(ctx, out, at, 520, 380, 0.07, 'triangle', 0.22)
      break
    case 'buy':
      tone(ctx, out, at, 523, 523, 0.14, 'triangle', 0.3)
      tone(ctx, out, at + 0.11, 784, 784, 0.26, 'triangle', 0.3)
      break
    case 'rent':
      ;[1319, 1760, 1319].forEach((f, i) => tone(ctx, out, at + i * 0.08, f, f, 0.16, 'sine', 0.24))
      break
    case 'bankrupt':
      ;[392, 330, 262, 165].forEach((f, i) => tone(ctx, out, at + i * 0.17, f, f * 0.94, 0.26, 'triangle', 0.32))
      break
    case 'roar':
      if (!replay(ctx, out, 'roar', at)) roar(ctx, out, at, 3)
      break
    case 'erupt':
      // Rồng lặn ào xuống, đất rung ầm ì mỗi lúc một to, nước hồ sôi; rồi nước nổ tung kèm tiếng sét.
      rush(ctx, out, at, 1.3, 900, 160, 0.3)
      tone(ctx, out, at + 0.3, 30, 58, EMERGE - 0.2, 'sawtooth', 0.3)
      rush(ctx, out, at + 0.4, EMERGE - 0.3, 70, 260, 0.45)
      rush(ctx, out, at + SWIRL, EMERGE - SWIRL + 0.2, 140, 700, 0.35)
      knock(ctx, out, at + EMERGE, 700, 0.8)
      tone(ctx, out, at + EMERGE, 120, 28, 1.5, 'sawtooth', 0.42)
      rush(ctx, out, at + EMERGE, 1.7, 1700, 180, 0.6)
      rush(ctx, out, at + EMERGE, 1.2, 300, 60, 0.5)
      break
    case 'splash':
      // Cả con rồng bổ xuống: ục một tiếng nặng, nước vỡ toang, rồi thân trườn ào ào tới khi hết.
      tone(ctx, out, at, 86, 24, 0.9, 'sine', 0.6)
      knock(ctx, out, at, 420, 0.7)
      rush(ctx, out, at, 0.9, 2400, 300, 0.6)
      rush(ctx, out, at + 0.12, 1.7, 900, 240, 0.34)
      break
    case 'slap':
      // Chót đuôi quật mặt nước, rồi nước rào rào rơi lại.
      knock(ctx, out, at, 1100, 0.45)
      rush(ctx, out, at, 0.35, 3000, 700, 0.4)
      rush(ctx, out, at + 0.18, 1.1, 1500, 400, 0.14)
      break
    case 'dive':
      tone(ctx, out, at, 92, 34, 2.2, 'sawtooth', 0.22)
      rush(ctx, out, at + 0.2, 1.8, 900, 160, 0.3)
      break
    case 'pearl':
      ;[1568, 2093, 2637, 3136].forEach((f, i) => tone(ctx, out, at + 1.45 + i * 0.07, f, f, 0.22, 'sine', 0.16))
      break
    case 'wave':
      wave(ctx, out, at)
      break
    case 'sneak':
      // Bước chân rón rén chạy nhanh dần, rồi tiếng xu leng keng trong bao.
      for (let i = 0, s = 0; i < 9; i++, s += 0.17 - i * 0.006) tone(ctx, out, at + s, i % 2 ? 330 : 262, i % 2 ? 247 : 196, 0.08, 'triangle', 0.2)
      ;[1760, 2093, 1568].forEach((f, i) => tone(ctx, out, at + 1.35 + i * 0.06, f, f, 0.14, 'sine', 0.14))
      break
    case 'thunder':
      rush(ctx, out, at, 1.9, 240, 700, 0.22)
      for (const [s, volume] of [[1.7, 0.4], [2.3, 0.28], [3.2, 0.2]] as const) {
        knock(ctx, out, at + s, 900, volume * 1.6)
        tone(ctx, out, at + s, 110, 32, 1.3, 'sawtooth', volume)
        rush(ctx, out, at + s, 1.4, 320, 70, volume * 1.3)
      }
      break
    case 'haunt':
      // Tiếng hú kéo lên rồi hạ xuống, hai giọng lệch nhau cho rợn.
      for (const [f, volume] of [[330, 0.2], [337, 0.14]] as const) {
        tone(ctx, out, at, f, f * 2.1, 0.55, 'sine', volume)
        tone(ctx, out, at + 0.5, f * 2.1, f * 0.8, 0.9, 'sine', volume)
      }
      rush(ctx, out, at, 1.3, 500, 1400, 0.1)
      break
    case 'drum':
      // Trống chầu ngoài đình: một tiếng trầm, ngân.
      boom(ctx, out, at, 70, 0.6)
      break
    case 'drums':
      // Trống lân: một câu bảy tiếng, lặp lại, kèm chũm chọe.
      for (let s = 0; s < seconds - 0.2; s += 1.44) {
        for (const [d, volume, pitch] of [[0, 0.42, 92], [0.36, 0.22, 120], [0.54, 0.3, 120], [0.72, 0.42, 92], [0.9, 0.2, 140], [1.08, 0.34, 120], [1.26, 0.26, 120]] as const) if (s + d < seconds) boom(ctx, out, at + s + d, pitch, volume * 0.7)
        for (const d of [0, 0.36, 0.72, 1.08]) if (s + d < seconds) rush(ctx, out, at + s + d, 0.26, 6200, 5200, 0.07)
      }
      break
    case 'firework':
      // Cả màn pháo hoa: bản thu đã có đủ các quả.
      if (!replay(ctx, out, 'firework', at)) for (const s of [0, 0.3, 0.55, 0.8, 1, 1.4, 1.9]) burst(ctx, out, at + s)
      break
    case 'cheer':
      ;[659, 784, 988, 1319].forEach((f, i) => tone(ctx, out, at + i * 0.08, f, f, i === 3 ? 0.4 : 0.14, 'triangle', 0.26))
      break
    case 'win':
      ;[523, 659, 784, 1047].forEach((f, i) => tone(ctx, out, at + i * 0.13, f, f, i === 3 ? 0.7 : 0.2, 'triangle', 0.3))
      break
  }
}

/** Phát các tiếng của một lần đổi trạng thái; tab ẩn hay chưa được phép thì thôi (AC-10, AC-11). Riêng tiếng gọi tới lượt thì tab ẩn vẫn kêu (`hidden`). */
export function play(list: readonly Cue[], hidden = false) {
  if (list.length === 0 || !context || context.state !== 'running' || (document.hidden && !hidden)) return
  try {
    const out = context.createGain()
    out.connect(context.destination)
    if (list.some((c) => c.sound === 'roll' || c.sound === 'siren')) {
      rolling?.disconnect()
      rolling = out
    }
    if (list.some((c) => c.sound === 'wave')) waving = out
    if (list.some((c) => DRAGON.has(c.sound))) dragon = out
    const now = context.currentTime + 0.02
    for (const cue of list) schedule(context, out, cue.sound, now + cue.at / 1000, cue.ms === undefined ? undefined : cue.ms / 1000)
  } catch {
    // Thiết bị âm thanh lỗi giữa chừng.
  }
}

/** Tắt tiếng đang phát dở khi người chơi bấm tắt. */
export function silence() {
  rolling?.disconnect()
  rolling = null
  waving?.disconnect()
  waving = null
  hushDragon()
}
