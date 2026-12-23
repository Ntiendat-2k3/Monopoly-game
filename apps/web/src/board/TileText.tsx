import { useEffect, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { BOARD, priceOf } from '@benden/rules'
import { tilePlacement } from './layout'
import { paint } from './look'

const COLUMNS = 6
const ROWS = 4
/** Cạnh một ô ảnh: tên và giá cần nét, số ô thì chữ to và bàn đang nhỏ. */
const NAME_CELL = 440
const NUMBER_CELL = 200
const HALF = 0.46

const isFlat = (id: number) => tilePlacement(id).inZ !== 0
/** Phía ngoài của ô nằm dưới chữ (đọc theo cạnh ngang hay dọc). */
const outsideBelow = (id: number) => {
  const p = tilePlacement(id)
  return (isFlat(id) ? -p.inZ : -p.inX) > 0
}

function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && g.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

function drawAll(g: CanvasRenderingContext2D, numbers: boolean, cell: number) {
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const tile of BOARD) {
    g.save()
    g.translate((tile.id % COLUMNS) * cell, Math.floor(tile.id / COLUMNS) * cell)
    // Chữ vẽ theo ô 512, co lại cho vừa ô ảnh.
    g.scale(cell / 512, cell / 512)
    const side = outsideBelow(tile.id) ? 1 : -1
    g.fillStyle = '#2B2350'
    if (numbers) {
      g.font = "700 190px Fredoka, sans-serif"
      g.fillText(String(tile.id).padStart(2, '0'), 256, 256 + side * 100)
    } else {
      const price = priceOf(tile.id)
      const y = 256 + side * 88
      g.font = "600 84px Fredoka, sans-serif"
      const lines = wrap(g, tile.name, 470)
      lines.forEach((l, i) => g.fillText(l, 256, y - (price ? 30 : 0) + (i - (lines.length - 1) / 2) * 78))
      if (price) {
        g.font = "500 62px Fredoka, sans-serif"
        g.fillStyle = '#7A6B93'
        g.fillText(`${price} CR`, 256, y + (lines.length > 1 ? 96 : 66))
      }
    }
    g.restore()
  }
}

/** Mặt chữ của 24 ô gộp thành một lưới, mỗi ô lấy một phần của ảnh chung. */
function textGeometry() {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (const { id } of BOARD) {
    const p = tilePlacement(id)
    const base = position.length / 3
    const col = id % COLUMNS
    const row = Math.floor(id / COLUMNS)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      const a = (u - 0.5) * 2 * HALF
      const b = (0.5 - v) * 2 * HALF
      // Cạnh ngang: chữ chạy theo +X. Cạnh dọc: chữ chạy theo −Z.
      position.push(p.x + (isFlat(id) ? a : b), 0.018, p.z + (isFlat(id) ? b : -a))
      uv.push((col + u) / COLUMNS, 1 - (row + 1 - v) / ROWS)
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

/** Tên và giá in trên ô; bàn nhỏ thì chỉ còn số ô (CN-15/AC-15). */
export function TileText({ numbers }: { numbers: boolean }) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const geometry = useMemo(textGeometry, [])
  const [ready, setReady] = useState(false)
  // Vẽ khi đã có Fredoka, không thì chữ ra font hệ thống.
  useEffect(() => {
    let alive = true
    const done = () => alive && setReady(true)
    Promise.all([document.fonts.load('600 20px Fredoka', 'Bến'), document.fonts.load('600 20px Fredoka', 'ệ')]).then(done, done)
    return () => {
      alive = false
    }
  }, [])
  // Vẽ sẵn cả hai: camera phóng vào hay lùi ra chỉ đổi tấm đang hiện, không phải vẽ lại chữ giữa lúc bay.
  const textures = useMemo(() => {
    if (!ready) return null
    const make = (n: boolean, cell: number) => paint(COLUMNS * cell, ROWS * cell, (g) => drawAll(g, n, cell))
    return [make(false, NAME_CELL), make(true, NUMBER_CELL)] as const
  }, [ready])
  useEffect(() => {
    textures?.forEach((texture) => gl.initTexture(texture))
    invalidate()
    return () => textures?.forEach((texture) => texture.dispose())
  }, [textures, gl, invalidate])
  useEffect(() => invalidate(), [numbers, invalidate])
  return textures?.map((texture, i) => (
    <mesh key={texture.uuid} geometry={geometry} frustumCulled={false} renderOrder={1} visible={numbers === (i === 1)}>
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  ))
}
