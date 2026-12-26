import { useEffect, useRef, useState } from 'react'

const KEY = 'benden.tips'
/** Mẹo cho ván đầu (YC-110), mỗi mẹo hiện một lần. Không mách trước hậu quả bất ngờ (BR-CN28-06). */
const TIPS = {
  roll: 'Bấm nút vàng để xóc. Ra đôi thì xong việc còn được xóc tiếp.',
  buy: 'Mua rồi thì ai ghé ô này cũng phải trả bạn. Có nhà thì thu nhiều hơn.',
  build: 'Mỗi lần ghé lại đất của mình là một lần được xây thêm.',
  takeover: 'Trả gấp đôi vốn là lấy được ô này, trừ khi nó đã có khách sạn.',
  debt: 'Bấm Bán ở từng món tới khi đủ, rồi bấm nút vàng để trả.',
  look: 'Trong lúc chờ, chạm một ô trên bàn để xem giá thuê.',
  slow: 'Máy vẽ hơi chậm. Vào Tuỳ chọn, hạ Đồ họa xuống cho mượt.',
} as const
export type TipId = keyof typeof TIPS

function read(): string[] {
  try {
    return (localStorage.getItem(KEY) ?? '').split(',').filter(Boolean)
  } catch {
    return ['all']
  }
}

/** Mẹo của việc đang chờ; đã xem hay bấm Đã hiểu thì thôi. `slow`: máy vẽ chậm, nhắc chuyện đó trước. */
export function Tip({ id: task, slow }: { id: TipId | null; slow: boolean }) {
  const [seen, setSeen] = useState(read)
  const id = slow && !seen.includes('slow') ? 'slow' : task
  const mark = (done: string) =>
    setSeen((was) => {
      const next = was.includes(done) ? was : [...was, done]
      try {
        localStorage.setItem(KEY, next.join(','))
      } catch {
        // Không lưu được thì lần mở sau hiện lại.
      }
      return next
    })
  // Qua việc khác là coi như đã đọc.
  const last = useRef<TipId | null>(null)
  useEffect(() => {
    if (last.current && last.current !== id) mark(last.current)
    last.current = id
  }, [id])
  if (!id || seen.includes('all') || seen.includes(id)) return null
  return (
    <div className="tip" role="note" data-testid="tip">
      <p>{TIPS[id]}</p>
      <button onClick={() => mark(id)}>Đã hiểu</button>
    </div>
  )
}
