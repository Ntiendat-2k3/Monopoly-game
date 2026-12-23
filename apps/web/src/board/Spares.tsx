import { Outline } from './Board'
import { Cup, Plate } from './Cup'
import { Die } from './Dice'
import { Marks } from './Owners'

const SPOT = [{ x: 0, z: 0, rotationY: 0, color: '#FFFFFF' }]

/**
 * Một bản ẩn của những thứ tới giữa ván mới hiện (xúc xắc, cốc, đĩa, viền chọn ô, dấu chủ đất). Có chúng trong cảnh từ đầu thì
 * chương trình vẽ được biên dịch lúc tải bàn và không bị bỏ đi: lần đầu hiện ra không khựng (CN-17/AC-15).
 */
export function Spares() {
  return (
    <group visible={false}>
      <Die />
      <Plate />
      <Cup />
      <Outline color="#FFFFFF" half={0.5} pulse={false} />
      <Marks spots={SPOT} y={0}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
      </Marks>
    </group>
  )
}
