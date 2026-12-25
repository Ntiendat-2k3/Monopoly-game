/**
 * Thu giọng nói (CN-25, YC-92) bằng VieNeu-TTS ngay trên máy phát triển, cần có `uv`. Lần đầu tải chừng 1 GB.
 *   pnpm thu-giong          thu các câu chưa có hay vừa đổi
 *   pnpm thu-giong --kiem   chỉ kể câu còn thiếu
 */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { Mp3Encoder } from '@breezystack/lamejs'
import { script } from '../../apps/web/src/lines.ts'
import { polish, readWav, type Sound } from './am-thanh.ts'
import { CUES, ENGINE, VOICES } from './giong.ts'

const OUT = resolve(import.meta.dirname, '../../apps/web/src/assets/giong')
const KBPS = 48

const lines = script()
const todo = lines.flatMap(({ who, id, kind, text }) => {
  const voice = VOICES[who]!
  const read = [CUES[kind], text].filter(Boolean).join(' ')
  // Đổi lời, giọng hay phần mềm thì mã đổi theo, nên chỉ thu lại đúng câu đó.
  const code = createHash('sha256').update([ENGINE, voice, read].join('\n')).digest('hex').slice(0, 8)
  const dir = join(OUT, who)
  const name = `${id}.${code}.mp3`
  const have = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`${id}.`)) : []
  return have.includes(name) ? [] : [{ who, voice, text: read, dir, name, /** Bản cũ, bỏ sau khi có bản mới */ old: have }]
})

function mp3({ rate, samples }: Sound) {
  const encoder = new Mp3Encoder(1, rate, KBPS)
  const parts: Uint8Array[] = []
  for (let i = 0; i < samples.length; i += 1152) parts.push(new Uint8Array(encoder.encodeBuffer(samples.subarray(i, i + 1152))))
  parts.push(new Uint8Array(encoder.flush()))
  return Buffer.concat(parts)
}

if (process.argv[2] === '--kiem') {
  console.log(todo.length === 0 ? `Đủ ${lines.length} câu` : `Còn thiếu ${todo.length}/${lines.length} câu`)
  process.exit(todo.length === 0 ? 0 : 1)
}
if (todo.length === 0) console.log('Không có câu nào cần thu')
else {
  const temp = mkdtempSync(join(tmpdir(), 'thu-giong-'))
  const wav = (i: number) => join(temp, `${i}.wav`)
  const list = join(temp, 'cau.json')
  writeFileSync(list, JSON.stringify(todo.map(({ text, voice }, i) => ({ text, voice, wav: wav(i) }))))
  const reader = spawn('uv', ['run', '--no-project', '--python', '3.12', '--with', ENGINE, 'python', join(import.meta.dirname, 'doc.py'), list], {
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, PYTHONUTF8: '1', HF_HUB_DISABLE_TELEMETRY: '1' },
  })
  const ended = new Promise<number | null>((done, fail) => reader.on('error', fail).on('close', done))
  let done = 0
  for await (const line of createInterface({ input: reader.stdout })) {
    if (!line.startsWith('{')) continue
    const { i, pace, odd } = JSON.parse(line) as { i: number; pace: number; odd: boolean }
    const job = todo[i]!
    const sound = polish(readWav(readFileSync(wav(i))))
    mkdirSync(job.dir, { recursive: true })
    writeFileSync(join(job.dir, job.name), mp3(sound))
    for (const f of job.old) rmSync(join(job.dir, f))
    console.log(`${++done}/${todo.length} ${job.who} ${job.name} ${(sound.samples.length / sound.rate).toFixed(1)} giây${odd ? `, NGHE LẠI: nhịp ${pace} chữ cái mỗi giây` : ''}`)
  }
  const code = await ended
  rmSync(temp, { recursive: true })
  console.log(`Xong ${done}/${todo.length} câu`)
  process.exitCode = code === 0 && done === todo.length ? 0 : 1
}
