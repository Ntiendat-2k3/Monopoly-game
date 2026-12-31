import { useCallback, useState } from 'react'
import { Frame, type BackdropProps, type Events, type Look, type SceneProps } from '../board/Frame'
import { PlainYard } from '../board/Yard'
import { pause } from '../steps'
import { Buildings } from './Buildings'
import { Dragon } from './Dragon'
import { Escort } from './Escort'
import { Ground, islandShape, seabedShape } from './Ground'
import { PoliceCar } from './PoliceCar'
import { Ruins, wetStone } from './Ruins'
import { SEA_DEEP, loadGround } from './shared'
import { SinkScene } from './SinkScene'
import { useSkyPack } from './skyPack'
import { SplitSync } from './SplitSync'
import { Stage } from './Stage'
import { useTetPack } from './tetPack'
import { TileProps, Town } from './Town'
import { Water, seaShape } from './Water'

function Backdrop({ quality, alive, beast, playing, late, restores, onLit, ...sky }: BackdropProps) {
  const pack = useSkyPack(late && sky.grand && (sky.chosen === '' || sky.chosen === 'sky'))
  const fest = useTetPack(late && sky.grand && (sky.chosen === '' || sky.chosen === 'tet'))
  /** Làng Tết đã hiện, nền trơn thôi vẽ (CN-42) */
  const [dressed, setDressed] = useState(false)
  const { onAir } = sky
  /** Đảo bay rồi thì rồng dưới hồ không còn; rồng mẹ thuộc về cảnh trên trời (CN-41) */
  const [gone, setGone] = useState(false)
  const rise = useCallback(
    (air: boolean, dived: boolean) => {
      onAir(air)
      setGone(dived)
    },
    [onAir],
  )
  const stage = <Stage key={restores} quality={quality} onLit={onLit} />
  // Cùng một chỗ trong cây dù bàn đang là hình nào: đổi hình mà gỡ ra thì phải dựng lại từ đầu.
  const show = fest && late && sky.grand && (sky.chosen === '' || sky.chosen === 'tet') && <fest.TetShow key="tet" isle={sky.isle} day={sky.day} quality={quality} alive={alive} still={sky.still} view={sky.view} air={sky.air} playing={playing} onAir={onAir} onShown={setDressed} />
  if (sky.isle === 'tet')
    return (
      <>
        {stage}
        {show}
        {!dressed && <PlainYard />}
        <TileProps />
      </>
    )
  return (
    <>
      {stage}
      {show}
      <SplitSync still={sky.still} />
      <Ground />
      <Water alive={alive} lite={quality === 0} />
      <Town quality={quality} playing={playing} restores={restores} />
      {late && sky.chosen !== 'tet' && <Ruins />}
      {late && beast && sky.chosen !== 'tet' && <SinkScene />}
      {beast && !gone && sky.isle !== 'sky' && <Dragon />}
      {pack && late && sky.grand && (sky.chosen === '' || sky.chosen === 'sky') && <pack.SkyShow {...sky} quality={quality} onAir={rise} />}
    </>
  )
}

const pier = () => wetStone('#b9b09a')

const LOOK: Look = {
  name: 'v2',
  film: true,
  sea: SEA_DEEP,
  faces: { color: '#E9E6E0', roughness: 0.48, envMapIntensity: 0.55, defines: { STANDARD: '', HOLY: 1, RIENG: 1, MATO: 1, VO: 1, KHE: 1 } },
  slab: { color: '#D8D2C6', roughness: 0.7, defines: { STANDARD: '', HOLY: 1, VO: 1, KHE: 1 } },
  Homes: Buildings,
  Police: PoliceCar,
  Chopper: Escort,
  splits: true,
  stone: pier,
  Backdrop,
}

/** Tải chất liệu, dựng sẵn các lưới nặng từng cái một trước khi mở cảnh; lỗi thì `load.ts` dùng hình cũ. */
export async function prepare() {
  await loadGround()
  for (const shape of [islandShape, seabedShape, seaShape]) {
    await pause()
    shape()
  }
}

/** Bộ hình mới, giống bản mẫu "Đảo thật và rồng" (CN-29 → CN-33). */
export default function Scene(props: SceneProps & Events) {
  return <Frame look={LOOK} {...props} />
}
