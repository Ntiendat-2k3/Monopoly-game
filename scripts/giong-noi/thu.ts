/**
 * Thu giọng nói bằng Gemini (CN-25, YC-92). Chạy trên máy phát triển, khóa GEMINI_API_KEY nằm trong .env.
 *   pnpm thu-giong            thu các câu chưa có hay vừa đổi
 *   pnpm thu-giong --mau DIR  thu câu mẫu của mọi giọng để nghe chọn, ghi vào DIR
 *   pnpm thu-giong --kiem     chỉ kể câu còn thiếu, không gọi mạng
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { GoogleGenAI } from '@google/genai'
import { Mp3Encoder } from '@breezystack/lamejs'
import { script } from '../../apps/web/src/lines.ts'
import { ACTORS, MODEL, MOODS } from './giong.ts'
import { polish, readWav } from './am-thanh.ts'

const OUT = resolve(import.meta.dirname, '../../apps/web/src/assets/giong')
const KBPS = 48
const AT_ONCE = 2
const TRIES = 5

type Job = { who: string; text: string; voice: string; style: string; dir: string; name: string; /** Bản cũ của cùng câu, bỏ sau khi có bản mới */ old: string[] }

const args = process.argv.slice(2)
const lines = script()

function jobs(): Job[] {
  if (args[0] === '--mau') {
    const dir = resolve(args[1] ?? 'mau-giong')
    const pick: Record<string, string> = { kinh: 'quote', muc: 'quote', song: 'quote', lua: 'quote', 'cai-nguc': 'cop-0' }
    return Object.entries(ACTORS).flatMap(([who, actor]) =>
      actor.voices.map((voice) => {
        const own = lines.filter((l) => l.who === who)
        const text = [own.find((l) => l.id === pick[who])!, own.find((l) => l.id === (who === 'cai-nguc' ? 'cop-3' : 'rentOutBig-2'))!].map((l) => l.text).join(' ')
        return { who, text, voice, style: actor.style, dir, name: `${who}-${voice}.mp3`, old: [] }
      }),
    )
  }
  return lines.flatMap(({ who, id, kind, text }) => {
    const actor = ACTORS[who]!
    const voice = actor.voices[0]
    const style = [actor.style, MOODS[kind]].filter(Boolean).join('; ')
    // Đổi lời, giọng hay cách diễn thì mã đổi theo, nên chỉ thu lại đúng câu đó.
    const code = createHash('sha256').update([MODEL, voice, style, text].join('\n')).digest('hex').slice(0, 8)
    const dir = join(OUT, who)
    const name = `${id}.${code}.mp3`
    const have = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`${id}.`)) : []
    return have.includes(name) ? [] : [{ who, text, voice, style, dir, name, old: have }]
  })
}

function mp3({ rate, samples }: { rate: number; samples: Int16Array }) {
  const encoder = new Mp3Encoder(1, rate, KBPS)
  const parts: Uint8Array[] = []
  for (let i = 0; i < samples.length; i += 1152) parts.push(new Uint8Array(encoder.encodeBuffer(samples.subarray(i, i + 1152))))
  parts.push(new Uint8Array(encoder.flush()))
  return Buffer.concat(parts)
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function record(ai: GoogleGenAI, job: Job) {
  for (let n = 1; ; n++) {
    try {
      const result = await ai.interactions.create({
        model: MODEL,
        input: [{ type: 'user_input', content: [{ type: 'text', text: job.text, annotations: [{ type: 'speech_metadata', style: job.style }] }] }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: job.voice, language: 'vi-VN' }] },
        // Tự lo việc thử lại ở dưới: SDK chờ đúng số giờ Google báo, có khi tới ngày mai.
      }, { maxRetries: 0, timeout: 60_000 })
      const data = result.output_audio?.data
      if (!data) throw new Error('Gemini không trả về tiếng')
      const sound = polish(readWav(Buffer.from(data, 'base64')))
      mkdirSync(job.dir, { recursive: true })
      writeFileSync(join(job.dir, job.name), mp3(sound))
      for (const f of job.old) rmSync(join(job.dir, f))
      return sound.samples.length / sound.rate
    } catch (error) {
      const { status, message = '' } = error as { status?: number; message?: string }
      // Hết hạn mức của ngày thì chờ cũng không được.
      const spent = status === 429 && /per day/.test(message)
      // Sai khóa hay sai lời gọi thì thử lại cũng vậy; hết lượt trong phút hay máy chủ bận thì chờ.
      if (n >= TRIES || spent || (status !== undefined && status !== 429 && status < 500)) throw error
      await wait(status === 429 ? 20_000 * n : 2000 * n)
    }
  }
}

const todo = jobs()
if (args[0] === '--kiem') {
  console.log(todo.length === 0 ? `Đủ ${lines.length} câu` : `Còn thiếu ${todo.length}/${lines.length} câu`)
  process.exit(todo.length === 0 ? 0 : 1)
}
if (todo.length === 0) console.log('Không có câu nào cần thu')
else {
  if (!process.env.GEMINI_API_KEY) {
    console.error('Thiếu GEMINI_API_KEY trong .env')
    process.exit(1)
  }
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: 'v1beta' } })
  const queue = [...todo]
  let done = 0
  let seconds = 0
  let failed = 0
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        try {
          const long = await record(ai, job)
          seconds += long
          console.log(`${++done}/${todo.length} ${job.who} ${job.name} ${long.toFixed(1)} giây`)
        } catch (error) {
          failed++
          const { status, message } = error as { status?: number; message: string }
          console.error(`Hỏng ${job.who} ${job.name}: ${message}`)
          // Khóa sai hay hết hạn mức: các câu sau cũng hỏng, dừng luôn. Chạy lại thì thu tiếp phần còn thiếu.
          if (status === 400 || status === 401 || status === 403 || status === 404 || status === 429) queue.length = 0
        }
      }
    }),
  )
  console.log(`Xong ${done}/${todo.length} câu, ${seconds.toFixed(0)} giây tiếng${failed ? `, hỏng ${failed}` : ''}`)
  process.exitCode = done === todo.length ? 0 : 1
}
