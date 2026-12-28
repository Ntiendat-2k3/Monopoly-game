import { pieceTiles } from '@benden/rules'
import { placeNow } from './layout'

/** Nước phủ trên mảnh đang ngập (CN-39), cho bộ hình không tách được đảo; bộ hình mới thì lún cả mảnh đất. */
export function Puddles({ piece }: { piece: number }) {
  return pieceTiles(piece).map((tile) => {
    const p = placeNow(tile)
    return (
      <mesh key={tile} position={[p.x, 0.07, p.z]} rotation={[-Math.PI / 2, 0, p.rotation]} renderOrder={3}>
        <planeGeometry args={[p.width, p.depth]} />
        <meshBasicMaterial color="#1FA7D8" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
      </mesh>
    )
  })
}
