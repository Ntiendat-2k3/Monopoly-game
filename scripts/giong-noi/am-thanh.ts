export type Sound = { rate: number; samples: Int16Array }

/** Đọc WAV 16 bit một kênh. */
export function readWav(data: Buffer): Sound {
  if (data.toString('latin1', 0, 4) !== 'RIFF') throw new Error('Không phải WAV')
  let rate = 0
  for (let at = 12; at + 8 <= data.length; ) {
    const id = data.toString('latin1', at, at + 4)
    const size = data.readUInt32LE(at + 4)
    const body = at + 8
    if (id === 'fmt ') {
      if (data.readUInt16LE(body + 2) !== 1 || data.readUInt16LE(body + 14) !== 16) throw new Error('Chỉ đọc WAV 16 bit một kênh')
      rate = data.readUInt32LE(body + 4)
    }
    if (id === 'data') {
      // Bản phát dần có thể ghi độ dài giả, nên lấy tới hết tệp là cùng.
      const count = Math.floor(Math.min(size, data.length - body) / 2)
      return { rate, samples: Int16Array.from({ length: count }, (_, i) => data.readInt16LE(body + i * 2)) }
    }
    at = body + size + (size % 2)
  }
  throw new Error('WAV không có tiếng')
}

const QUIET = 0.01
const LOUD = 0.12
const PEAK = 0.89

/** Cắt khoảng lặng hai đầu và đưa các câu về cùng độ to, đỉnh không vượt ngưỡng. */
export function polish({ rate, samples }: Sound): Sound {
  const loud = (v: number) => Math.abs(v) > QUIET * 32768
  const first = samples.findIndex(loud)
  if (first < 0) throw new Error('Tệp tiếng toàn khoảng lặng')
  const cut = samples.slice(Math.max(0, first - Math.round(rate * 0.03)), Math.min(samples.length, samples.findLastIndex(loud) + Math.round(rate * 0.12)))
  let peak = 0
  let power = 0
  for (const v of cut) {
    peak = Math.max(peak, Math.abs(v) / 32768)
    power += (v / 32768) ** 2
  }
  const gain = Math.min(LOUD / Math.sqrt(power / cut.length), PEAK / peak)
  return { rate, samples: cut.map((v) => Math.round(v * gain)) }
}
