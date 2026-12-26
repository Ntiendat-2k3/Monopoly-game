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
  'rong.bin': { images: 'vay_n vay_m rong2_n rong2_m', models: { rong2: 'dau ham tay' } },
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

/** Bước nhỏ nhất của uv: một phần tư điểm ảnh của ảnh 512. */
const UV_STEP = 1 / 2048
/** Số có dấu thành số không âm, số nhỏ vẫn nhỏ. */
const zigzag = (v) => ((v << 1) ^ (v >> 31)) >>> 0

/**
 * Nén mô hình: vị trí và uv 16 bit, pháp tuyến 8 bit, màu đỉnh 8 bit (căn bậc hai của màu tuyến tính).
 * Đỉnh trùng hệt thì gộp, đỉnh xếp theo thứ tự được dùng, mỗi thành phần chỉ ghi phần chênh so với đỉnh trước, byte thấp và byte cao để
 * riêng: gzip nhỏ đi chừng 40% so với ghi thẳng. Đọc lại ở `apps/web/src/board-v2/models.ts`.
 */
function packModels(files) {
  const index = {}
  /** Mỗi loại số liệu một luồng, nối qua mọi mẫu. */
  const streams = { p: [], n: [], u: [], c: [], i: [] }
  const put = (name, order, values, stride, width, bytes) => {
    for (let e = 0; e < width; e++) {
      const planes = Array.from({ length: bytes }, () => Buffer.alloc(order.length))
      let before = 0
      order.forEach((v, k) => {
        const now = values[v * stride + e]
        const z = zigzag(now - before)
        if (z >= 2 ** (8 * bytes)) throw new Error('chênh quá lớn')
        planes.forEach((plane, b) => (plane[k] = (z >>> (8 * b)) & 255))
        before = now
      })
      streams[name].push(...planes)
    }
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
        const corners = read(p.indices).data
        const count = position.length / 3
        const reach = position.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6)
        const uvReach = uv ? uv.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6) : 1
        const uvStep = Math.max(UV_STEP, uvReach / 16383)
        const full = color ? { Uint8Array: 255, Uint16Array: 65535 }[color.Type.name] ?? 1 : 1
        const P = new Int32Array(count * 3)
        const N = new Int32Array(count * 3)
        const U = new Int32Array(count * 2)
        const C = new Int32Array(count * 3)
        for (let i = 0; i < count; i++) {
          for (let e = 0; e < 3; e++) {
            P[i * 3 + e] = Math.round((position[i * 3 + e] / reach) * 16383)
            N[i * 3 + e] = Math.round(normal[i * 3 + e] * 127)
            if (color) C[i * 3 + e] = Math.round(Math.sqrt(Math.min(1, Math.max(0, color.data[i * color.width + e] / full))) * 255)
          }
          if (uv) for (let e = 0; e < 2; e++) U[i * 2 + e] = Math.round(uv[i * 2 + e] / uvStep)
        }
        const seen = new Map()
        const order = []
        const triangle = Array.from(corners, (i) => {
          const key = [...P.subarray(i * 3, i * 3 + 3), ...N.subarray(i * 3, i * 3 + 3), ...U.subarray(i * 2, i * 2 + 2), ...C.subarray(i * 3, i * 3 + 3)].join()
          if (!seen.has(key)) seen.set(key, order.push(i) - 1)
          return seen.get(key)
        })
        if (order.length >= 65536) throw new Error(`${name} quá nhiều đỉnh`)
        put('p', order, P, 3, 3, 2)
        put('n', order, N, 3, 3, 2)
        put('u', order, U, 2, 2, 2)
        if (color) put('c', order, C, 3, 3, 2)
        // Đỉnh mới thì ghi 0, đỉnh đã có thì ghi lùi lại bao nhiêu.
        const back = [Buffer.alloc(triangle.length), Buffer.alloc(triangle.length)]
        let next = 0
        triangle.forEach((v, k) => {
          back[0][k] = (next - v) & 255
          back[1][k] = (next - v) >> 8
          if (v === next) next++
        })
        streams.i.push(...back)
        triangles += triangle.length / 3
        return { material: json.materials?.[p.material]?.name ?? '', count: order.length, indices: triangle.length, reach, uvStep, color: Boolean(color) }
      })
    }
  }
  const data = Object.fromEntries(Object.entries(streams).map(([name, parts]) => [name, Buffer.concat(parts)]))
  const at = {}
  let end = 0
  for (const [name, bytes] of Object.entries(data)) {
    at[name] = end
    end += bytes.length
  }
  const head = Buffer.from(JSON.stringify({ at, models: index }))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  console.log('  mô hình', Object.keys(index).length, 'mẫu', triangles, 'tam giác')
  return gzipSync(Buffer.concat([size, head, ...Object.values(data)]), { level: 9 })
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
