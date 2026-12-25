// Gói chất liệu và mô hình của v2 để tải một lần. Chạy ở gốc repo: node art/source/v2/goi.mjs
// Khuôn: uint32 độ dài JSON, JSON {tên: [đầu, dài]}, rồi dữ liệu. Mục `mau` là mô hình (gzip), các mục khác là ảnh WebP.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const PACKS = {
  'dat.bin': { images: 'cat_d cat_n co_d co_n gach_d nhua_d da_d da_n song bot troi' },
  'pho.bin': {
    images: 'vua_d vua_n ngoi_d ngoi_n go_d go_n ton_d ton_n betong_d betong_n la_d la_n dua_d than_d da0_d da0_n da1_d da1_n phao_d tau_hull_d tau_sails_d tau_rigging_d',
    models: {
      pho: 'ong0 ong1 ong2 ong3 ong4 ngoi0 ngoi1 chanquay duquay cabin rap0 rap1 sap0 sap1 odu0 odu1 odu2 den caugo sen thung haidang cautau bar tauca buom0 buom1 xe0 xe1 xe2 xecs tu ngua',
      o: 'con0 con1 con2 khachsan luong buyt benxe phatnguoi damcuoi tramdien thapnuoc hopqua dongbao bantai',
      cay: 'cay0_than co hoa bui da0 da1 phao',
      nhe: 'da0_nho da1_nho tauco_nhe dua_nhe',
    },
  },
  'rong.bin': { images: 'vay_n vay_m rong_n rong_m', models: { rong: 'dau ham chan' } },
}

const TYPES = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }

function readGlb(file) {
  const raw = readFileSync(`art/export/v2/${file}.glb`)
  const length = raw.readUInt32LE(12)
  const json = JSON.parse(raw.subarray(20, 20 + length))
  const data = raw.subarray(28 + length)
  const read = (i) => {
    const a = json.accessors[i]
    const Type = TYPES[a.componentType]
    const width = WIDTH[a.type]
    const at = data.byteOffset + (json.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0)
    return { data: new Type(data.buffer.slice(at, at + a.count * width * Type.BYTES_PER_ELEMENT)), width, Type }
  }
  return { json, read }
}

/** Nén mô hình: vị trí và uv int16, pháp tuyến int8, màu đỉnh uint8 (căn bậc hai của màu tuyến tính). */
function packModels(files) {
  const index = {}
  const parts = []
  let at = 0
  const put = (array) => {
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
    const pad = (4 - (bytes.length % 4)) % 4
    const start = at
    parts.push(bytes, Buffer.alloc(pad))
    at += bytes.length + pad
    return start
  }
  let triangles = 0
  for (const [file, names] of Object.entries(files)) {
    const { json, read } = readGlb(file)
    for (const name of names.split(' ')) {
      const node = json.nodes.find((n) => n.name === name)
      if (!node) throw new Error(`${file}.glb không có ${name}`)
      index[name] = json.meshes[node.mesh].primitives.map((p) => {
        const position = read(p.attributes.POSITION).data
        const normal = read(p.attributes.NORMAL).data
        const uv = p.attributes.TEXCOORD_0 === undefined ? null : read(p.attributes.TEXCOORD_0).data
        const color = p.attributes.COLOR_0 === undefined ? null : read(p.attributes.COLOR_0)
        const order = read(p.indices).data
        const count = position.length / 3
        const reach = position.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6)
        const uvReach = uv ? uv.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6) : 1
        const P = new Int16Array(count * 4)
        const N = new Int8Array(count * 4)
        const U = new Int16Array(count * 2)
        const C = new Uint8Array(count * 4).fill(255)
        const full = color ? { Uint8Array: 255, Uint16Array: 65535 }[color.Type.name] ?? 1 : 1
        for (let i = 0; i < count; i++) {
          for (let e = 0; e < 3; e++) {
            P[i * 4 + e] = Math.round((position[i * 3 + e] / reach) * 32767)
            N[i * 4 + e] = Math.round(normal[i * 3 + e] * 127)
            if (color) C[i * 4 + e] = Math.round(Math.sqrt(Math.min(1, Math.max(0, color.data[i * color.width + e] / full))) * 255)
          }
          if (uv) for (let e = 0; e < 2; e++) U[i * 2 + e] = Math.round((uv[i * 2 + e] / uvReach) * 32767)
        }
        triangles += order.length / 3
        const wide = count >= 65536
        return {
          material: json.materials?.[p.material]?.name ?? '',
          count,
          indices: order.length,
          reach,
          uvReach,
          position: put(P),
          normal: put(N),
          uv: put(U),
          color: color ? put(C) : -1,
          index: put(wide ? Uint32Array.from(order) : Uint16Array.from(order)),
          wide,
        }
      })
    }
  }
  const head = Buffer.from(JSON.stringify(index))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  const pad = Buffer.alloc((4 - ((4 + head.length) % 4)) % 4, 32)
  console.log('  mô hình', Object.keys(index).length, 'mẫu', triangles, 'tam giác')
  return gzipSync(Buffer.concat([size, head, pad, ...parts]), { level: 9 })
}

for (const [pack, { images, models }] of Object.entries(PACKS)) {
  const index = {}
  const parts = []
  let at = 0
  const put = (name, data) => {
    index[name] = [at, data.length]
    parts.push(data)
    at += data.length
  }
  for (const name of images.split(' ')) {
    const file = `art/source/v2/chat-lieu/${name}.webp`
    if (!existsSync(file)) throw new Error(`thiếu ${file}`)
    put(name, readFileSync(file))
  }
  if (models) put('mau', packModels(models))
  const head = Buffer.from(JSON.stringify(index))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  writeFileSync(`apps/web/src/assets/v2/${pack}`, Buffer.concat([size, head, ...parts]))
  console.log(pack, parts.length, 'mục', Math.round(at / 1024), 'KB')
}
