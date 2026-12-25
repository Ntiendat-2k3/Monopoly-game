// Gói nhiều ảnh WebP vào một tệp để tải một lần: uint32 độ dài JSON, JSON {tên: [đầu, dài]}, rồi dữ liệu.
// Chạy ở gốc repo: node art/source/v2/goi.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const FROM = 'art/source/v2/chat-lieu'
const PACKS = {
  'dat.bin': ['cat_d', 'cat_n', 'co_d', 'co_n', 'gach_d', 'nhua_d', 'da_d', 'da_n', 'song', 'bot', 'troi'],
}

const have = new Set(readdirSync(FROM))
for (const [pack, names] of Object.entries(PACKS)) {
  const index = {}
  const parts = []
  let at = 0
  for (const name of names) {
    if (!have.has(`${name}.webp`)) throw new Error(`thiếu ${name}.webp`)
    const data = readFileSync(`${FROM}/${name}.webp`)
    index[name] = [at, data.length]
    parts.push(data)
    at += data.length
  }
  const head = Buffer.from(JSON.stringify(index))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  writeFileSync(`apps/web/src/assets/v2/${pack}`, Buffer.concat([size, head, ...parts]))
  console.log(pack, names.length, 'ảnh', Math.round(at / 1024), 'KB')
}
