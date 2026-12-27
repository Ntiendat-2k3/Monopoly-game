import { Frame, type BackdropProps, type Events, type Look, type SceneProps } from './Frame'
import { Island } from './Island'
import { SEA } from './look'
import { Stage } from './Stage'
import { Town } from './Town'

function Backdrop({ quality, alive, playing, broken, restores, onLit }: BackdropProps) {
  return (
    <>
      <Stage key={restores} quality={quality} onLit={onLit} />
      <Island alive={alive} playing={playing} docked={broken} />
      <Town />
    </>
  )
}

const LOOK: Look = { name: 'v1', film: false, sea: SEA, Backdrop }

/** Toàn bộ phần 3D của bộ hình cũ, nằm trong gói tải riêng (YC-41); `BoardFrame` nạp và dựng lại. */
export default function Scene(props: SceneProps & Events) {
  return <Frame look={LOOK} {...props} />
}
