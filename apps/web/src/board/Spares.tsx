import { Outline } from './Board'
import { Cup, Plate } from './Cup'
import { Die } from './Dice'
import { FADED, FADED_ROW, ROW_SHADOW, SOLID, SOLID_ROW } from './parts'

/**
 * Một bản ẩn của những thứ tới giữa ván mới hiện (xúc xắc, nhà, cốc, đĩa, viền chọn ô). Có chúng trong cảnh từ đầu thì
 * chương trình vẽ được biên dịch lúc tải bàn và không bị bỏ đi: lần đầu hiện ra không khựng (CN-17/AC-15).
 */
export function Spares() {
  return (
    <group visible={false}>
      <Die />
      <Plate />
      <Cup />
      {/* Nhà dùng hai vật liệu này: có sẵn từ đầu thì mẫu tới lúc nào hiện ngay lúc đó. */}
      {[SOLID, FADED].map((material, i) => (
        <mesh key={i} material={material} castShadow receiveShadow dispose={null}>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </mesh>
      ))}
      {/* Dãy nhà con vẽ gộp là một chương trình khác. */}
      {[SOLID_ROW, FADED_ROW].map((material, i) => (
        <instancedMesh key={i} args={[undefined, material, 1]} customDepthMaterial={ROW_SHADOW} castShadow receiveShadow dispose={null}>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
        </instancedMesh>
      ))}
      <Outline color="#FFFFFF" width={1} pulse={false} />
    </group>
  )
}
