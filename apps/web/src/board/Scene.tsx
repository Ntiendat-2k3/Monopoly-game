import { Frame, type BackdropProps, type Events, type Look, type SceneProps } from './Frame'
import { Island } from './Island'
import { shapeKey } from './layout'
import { SEA } from './look'
import { Stage } from './Stage'
import { TileProps, Town } from './Town'
import { PlainYard } from './Yard'

function Backdrop({ quality, alive, playing, isle, restores, onLit }: BackdropProps) {
  return (
    <>
      <Stage key={restores} quality={quality} onLit={onLit} />
      {isle === 'tet' ? (
        <PlainYard />
      ) : (
        <>
          <Island alive={alive} playing={playing} docked={isle === 'broken'} />
          <Town />
        </>
      )}
      <TileProps shape={shapeKey(isle)} />
    </>
  )
}

const LOOK: Look = { name: 'v1', film: false, sea: SEA, Backdrop }

/** Toàn bộ phần 3D của bộ hình cũ, nằm trong gói tải riêng (YC-41); `BoardFrame` nạp và dựng lại. */
export default function Scene(props: SceneProps & Events) {
  return <Frame look={LOOK} {...props} />
}
