import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { onTileNow } from './layout'
import { paint } from './look'

const FLAGS = ['#E8476A', '#3E8EE0', '#35A56B', '#FF8A1F', '#6F67C4']

/** Dây cờ và chữ "×2". */
function draw(g: CanvasRenderingContext2D) {
  g.lineWidth = 6
  g.strokeStyle = '#2B2350'
  g.beginPath()
  g.moveTo(8, 12)
  g.quadraticCurveTo(128, 52, 248, 12)
  g.stroke()
  FLAGS.forEach((color, i) => {
    const x = 34 + i * 47
    const y = 14 + 19 * (1 - ((x - 128) / 120) ** 2)
    g.fillStyle = color
    g.beginPath()
    g.moveTo(x - 19, y)
    g.lineTo(x + 19, y)
    g.lineTo(x, y + 38)
    g.fill()
  })
  g.fillStyle = '#2B2350'
  g.beginPath()
  g.roundRect(58, 80, 140, 84, 42)
  g.fill()
  g.fillStyle = '#FFB829'
  g.beginPath()
  g.roundRect(65, 87, 126, 70, 35)
  g.fill()
  g.fillStyle = '#2B2350'
  g.font = '700 58px Fredoka, sans-serif'
  g.textAlign = 'center'
  g.fillText('×2', 128, 142)
}

/** Dấu hội chợ, treo trên dải nhà của ô (YC-76). Luôn quay mặt về người xem. */
export function Festival({ tile }: { tile: number }) {
  const invalidate = useThree((s) => s.invalidate)
  const map = useMemo(() => paint(256, 172, draw), [])
  useEffect(() => () => map.dispose(), [map])
  useEffect(() => {
    invalidate()
    return () => invalidate()
  }, [tile, invalidate])
  const { x, z } = onTileNow(tile, 0, -0.45)
  return (
    <sprite position={[x, 0.78, z]} scale={[0.8, 0.54, 1]} renderOrder={3}>
      <spriteMaterial map={map} transparent depthWrite={false} />
    </sprite>
  )
}
