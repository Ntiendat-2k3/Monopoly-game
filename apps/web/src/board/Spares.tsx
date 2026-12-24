import { Outline } from './Board'
import { Cup, Plate } from './Cup'
import { Die } from './Dice'
import { Marks } from './Owners'
import { FADED, SOLID } from './parts'

const SPOT = [{ x: 0, z: 0, color: '#FFFFFF' }]

/**
 * Một bản ẩn của những thứ tới giữa ván mới hiện (xúc xắc, nhà, cốc, đĩa, viền chọn ô, dấu chủ đất). Có chúng trong cảnh từ đầu thì
 * chương trình vẽ được biên dịch lúc tải bàn và không bị bỏ đi: lần đầu hiện ra không khựng (CN-17/AC-15).
 */
export function Spares() {
  return (
    <group visible={false}>
      <Die />
      <Plate />
      <Cup />
      {/* Nhà và mô hình ô dùng ba vật liệu này: có sẵn từ đầu thì mẫu tới lúc nào hiện ngay lúc đó. */}
      {[SOLID, FADED.house, FADED.tile].map((material, i) => (
        <mesh key={i} material={material} castShadow receiveShadow dispose={null}>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </mesh>
      ))}
      {/* Dãy nhà con vẽ gộp là một chương trình khác. */}
      {[SOLID, FADED.house].map((material, i) => (
        <instancedMesh key={i} args={[undefined, material, 1]} castShadow receiveShadow dispose={null}>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </instancedMesh>
      ))}
      <Outline color="#FFFFFF" half={0.5} pulse={false} />
      <Marks spots={SPOT} y={0}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
      </Marks>
    </group>
  )
}
