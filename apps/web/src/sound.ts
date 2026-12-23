import { COVER_MS, SHAKE_END_MS, type Cue, type Sound } from './board/motion'

/** Âm thanh tổng hợp bằng Web Audio (BR-CN19-02). Mọi lỗi đều bỏ qua: không có tiếng thì ván vẫn chơi (BR-12). */

let context: AudioContext | null = null
/** Đầu ra của lần tung đang phát, để lần tung sau cắt các tiếng gõ còn lại. */
let rolling: GainNode | null = null

/** Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm trang hay gõ phím. */
function unlock() {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {
    // Không có Web Audio.
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
}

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

/** Xếp lịch một tiếng vào lúc `at` (giây của `ctx`). */
export function schedule(ctx: BaseAudioContext, out: AudioNode, sound: Sound, at: number) {
  switch (sound) {
    case 'roll':
      // Cốc úp xuống đĩa, xúc xắc lạch cạch bên trong, rồi tiếng mở cốc (khớp COVER_MS, SHAKE_END_MS).
      knock(ctx, out, at + COVER_MS / 1000, 700, 0.9)
      for (let i = 0, s = COVER_MS / 1000 + 0.1; s < SHAKE_END_MS / 1000 - 0.12; i++, s += 0.075 + (i % 3) * 0.022) knock(ctx, out, at + s, 1500 + ((i * 7) % 5) * 330, 0.42 + (i % 4) * 0.1)
      tone(ctx, out, at + SHAKE_END_MS / 1000, 420, 880, 0.2, 'triangle', 0.2)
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
    case 'win':
      ;[523, 659, 784, 1047].forEach((f, i) => tone(ctx, out, at + i * 0.13, f, f, i === 3 ? 0.7 : 0.2, 'triangle', 0.3))
      break
  }
}

/** Phát các tiếng của một lần đổi trạng thái; tab ẩn hay chưa được phép thì thôi (AC-10, AC-11). */
export function play(list: readonly Cue[]) {
  if (list.length === 0 || !context || context.state !== 'running' || document.hidden) return
  try {
    const out = context.createGain()
    out.connect(context.destination)
    if (list.some((c) => c.sound === 'roll')) {
      rolling?.disconnect()
      rolling = out
    }
    const now = context.currentTime + 0.02
    for (const cue of list) schedule(context, out, cue.sound, now + cue.at / 1000)
  } catch {
    // Thiết bị âm thanh lỗi giữa chừng.
  }
}

/** Tắt tiếng đang phát dở khi người chơi bấm tắt. */
export function silence() {
  rolling?.disconnect()
  rolling = null
}
