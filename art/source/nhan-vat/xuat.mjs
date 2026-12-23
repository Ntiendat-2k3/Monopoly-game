// Xuất ảnh nhân vật cho web: `node art/source/nhan-vat/xuat.mjs` (chạy ở gốc repo, dùng Edge có sẵn).
//   mỗi hình lớn và mỗi lớp có thêm bản `-nho` 720×997 cho điện thoại
//   <id>-{nghi,vui,lo}.webp  hình lớn 950×1315      <id>-{l1..l4,l3nham}.webp  các lớp để nghiêng theo tay
//   mat/<id>-<nét>.webp      chân dung vuông 160    quan/<id>.webp             tấm quân cờ 256×320
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { C, svg } from './ve.mjs'
const { chromium } = createRequire(new URL('../../../apps/web/package.json', import.meta.url))('@playwright/test')
const OUT = new URL('../../../apps/web/src/assets/nhan-vat/', import.meta.url)
for (const d of ['', 'mat/', 'quan/']) fs.mkdirSync(new URL(d, OUT), { recursive: true })
const ALL = ['back', 'body', 'face', 'fr']
const BIG = { nghi: ['nghi', ALL], vui: ['vui', ALL], lo: ['lo', ALL], l1: ['nghi', ['back']], l2: ['nghi', ['body']], l3: ['nghi', ['face']], l3nham: ['nham', ['face']], l4: ['nghi', ['fr']] }
/** Bảy nét của `Mood` trong apps/web/src/moods.ts → nét vẽ */
const MOODS = { idle: 'nghi', turn: 'turn', buy: 'buy', collect: 'vui', pay: 'pay', trouble: 'lo', win: 'win' }
/** Màu nền tấm quân, theo `color` trong apps/web/src/characters.tsx */
const TOKEN = { kinh: '#10D5E8', muc: '#FF3D8E', song: '#FFC02E', lua: '#C9C2FF' }
const draw = async ({ s, kind, color }) => {
  const i = new Image()
  i.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }))
  await i.decode()
  const c = document.createElement('canvas')
  const g = c.getContext('2d')
  if (kind === 'big' || kind === 'nho') {
    c.width = kind === 'big' ? 950 : 720
    c.height = kind === 'big' ? 1315 : 997
    g.drawImage(i, 0, 0, c.width, c.height)
  } else if (kind === 'mat') {
    c.width = c.height = 160
    g.drawImage(i, -40, -43, 240, 332)
  } else {
    c.width = 256
    c.height = 320
    g.scale(0.5, 0.5)
    g.beginPath()
    g.moveTo(26, 640)
    g.lineTo(26, 256)
    g.arc(256, 256, 230, Math.PI, 0)
    g.lineTo(486, 640)
    g.closePath()
    g.fillStyle = '#fff'
    g.fill()
    g.beginPath()
    g.roundRect(52, 52, 408, 580, 204)
    g.clip()
    g.fillStyle = color
    g.fillRect(0, 0, 512, 640)
    g.drawImage(i, -74, -8, 660, 914)
  }
  return c.toDataURL('image/webp', kind === 'big' ? 0.86 : kind === 'nho' ? 0.82 : 0.9)
}
const b = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' })
const p = await b.newPage()
let total = 0
const save = async (name, id, mood, layers, kind) => {
  const s = svg(id, mood, layers).replace(/viewBox="[^"]*" width="700" height="1210"/, 'viewBox="120 150 760 1052" width="950" height="1315"')
  const url = await p.evaluate(draw, { s, kind, color: TOKEN[id] })
  const buf = Buffer.from(url.split(',')[1], 'base64')
  total += buf.length
  fs.writeFileSync(new URL(`${name}.webp`, OUT), buf)
}
for (const id of Object.keys(C)) {
  for (const [n, [mood, layers]] of Object.entries(BIG)) {
    await save(`${id}-${n}`, id, mood, layers, 'big')
    await save(`${id}-${n}-nho`, id, mood, layers, 'nho')
  }
  for (const [n, mood] of Object.entries(MOODS)) await save(`mat/${id}-${n}`, id, mood, ALL, 'mat')
  await save(`quan/${id}`, id, 'nghi', ALL, 'quan')
}
await b.close()
console.log('KB', Math.round(total / 1024))
