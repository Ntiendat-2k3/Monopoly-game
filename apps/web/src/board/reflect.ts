import { BoxGeometry, Group, Mesh, PerspectiveCamera, PMREMGenerator, Scene, type Material, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { compileAhead } from './warm'

/** Phần riêng của `PMREMGenerator` (r187): mọi bước lọc đều vẽ qua hàm này. */
type Filters = { _renderCube?: (target: unknown, lod: number, material: Material) => void }

/** Vật liệu lọc của `maker`: chạy thử một lượt trên cảnh trống mà không vẽ, chỉ ghi lại. Three đổi cách làm thì trả về rỗng. */
function filtersOf(maker: PMREMGenerator, blur: number): Group {
  const found = new Set<Material>()
  const inside = maker as unknown as Filters
  if (inside._renderCube) {
    inside._renderCube = (_target, _lod, material) => void found.add(material)
    try {
      maker.fromScene(new Scene(), blur).dispose()
    } finally {
      delete inside._renderCube
    }
  }
  const box = new BoxGeometry()
  return new Group().add(...[...found].map((material) => new Mesh(box, material)))
}

/**
 * Chụp `room` thành ảnh phản chiếu. Mọi chương trình vẽ được biên dịch ngầm trước, nên trang không đứng hình lúc chụp
 * (CN-17/AC-23). `alive` trả về false giữa chừng thì thôi, trả về null.
 */
export async function reflect(gl: WebGLRenderer, room: Scene, blur: number, alive: () => boolean): Promise<WebGLRenderTarget | null> {
  const camera = new PerspectiveCamera(90, 1)
  const maker = new PMREMGenerator(gl)
  try {
    const filters = filtersOf(maker, blur)
    await Promise.all([compileAhead(gl, room, camera, room, true), compileAhead(gl, filters, camera, filters, true)])
    return alive() ? maker.fromScene(room, blur, 0.1, 100) : null
  } finally {
    maker.dispose()
  }
}
