/** Vòng xoay chờ dùng chung; chữ chỉ dành cho trình đọc màn hình. */
export function Waiting({ label }: { label: string }) {
  return (
    <span className="spinner" role="status">
      <span className="sr">{label}</span>
    </span>
  )
}
