import { characterStyle } from './characters'
import { artUrl, portraitUrl } from './Portrait'
import { money, type EndRow } from './EndScreen'

const W = 1080
const H = 1350

async function load(url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

/** Ảnh khoe kết quả ván (CN-28), vẽ theo màn kết thúc; mọi người đều ghi bằng tên. */
async function draw(rows: EndRow[], round: number): Promise<Blob> {
  const first = rows[0]!
  const style = characterStyle(first.character)
  const [star, ...faces] = await Promise.all([load(artUrl(style.id, 'vui')), ...rows.map((r, i) => load(portraitUrl(characterStyle(r.character).id, i === 0 ? 'win' : 'trouble'))), document.fonts.load('700 40px Fredoka', 'Cháy Túi')])
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  const text = (s: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'left', room = W) => {
    g.font = `${weight} ${size}px Fredoka, sans-serif`
    g.fillStyle = color
    g.textAlign = align
    g.fillText(s, x, y, room)
  }
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  g.fillStyle = style.back
  g.fillRect(0, 0, W, H)
  g.fillStyle = style.disc
  g.beginPath()
  g.arc(640, 560, 430, 0, Math.PI * 2)
  g.fill()
  const top = H - 60 - rows.length * 150
  const image = star as HTMLImageElement
  const tall = (680 * image.naturalHeight) / image.naturalWidth
  g.drawImage(image, 400, Math.max(190, top - 34 - tall), 680, tall)
  const bright = style.ink === '#fff' ? '#FFD26B' : style.ink
  text('Cháy Túi', 56, 100, 52, bright, 700)
  text(`Hết ván sau ${round} vòng`, W - 56, 96, 36, style.ink, 500, 'right')
  text(first.name, 56, 250, 100, bright, 700, 'left', 620)
  text('thắng!', 56, 350, 100, bright, 700)
  box(0, top - 44, W, H, 60, '#FFF6E6')
  rows.forEach((r, i) => {
    const y = top + i * 150
    box(36, y, W - 72, 136, 34, i === 0 ? '#FFE3A0' : '#FFFFFF')
    text(String(i + 1), 84, y + 84, 46, '#2B2350', 600, 'center')
    g.save()
    g.beginPath()
    g.roundRect(124, y + 14, 108, 108, 28)
    g.clip()
    g.drawImage(faces[i] as HTMLImageElement, 124, y + 14, 108, 108)
    g.restore()
    text(r.name, 256, y + 52, 38, '#2B2350', 600, 'left', 440)
    text(r.title, 256, y + 92, 32, '#A8123F', 600, 'left', 440)
    text(r.why, 256, y + 124, 27, '#5E4F80', 400, 'left', 440)
    text(i === 0 ? money(r.worth) : r.out, W - 64, y + 66, i === 0 ? 46 : 36, i === 0 ? '#2B2350' : '#A8123F', 600, 'right')
    text(i === 0 ? `${r.lands} đất, ${r.hotels} khách sạn` : r.round > 0 ? `vòng ${r.round}` : '', W - 64, y + 106, 28, '#5E4F80', 400, 'right')
  })
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('Không vẽ được ảnh'))), 'image/png'))
}

/** Điện thoại mở bảng chia sẻ của máy; máy không chia sẻ được tệp thì tải ảnh về. */
export async function shareEnd(rows: EndRow[], round: number) {
  const file = new File([await draw(rows, round)], 'chay-tui.png', { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file], text: `${rows[0]!.name} thắng ván Cháy Túi sau ${round} vòng` })
    } catch (err) {
      // Người chơi tự đóng bảng chia sẻ; lỗi khác thì tải về.
      if ((err as Error).name === 'AbortError') return
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
