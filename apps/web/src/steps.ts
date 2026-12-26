/** Nhường luồng chính cho cú chạm đang chờ. */
export const pause = () => new Promise<void>((resolve) => setTimeout(resolve))

/** Dựng một lần, các lần sau dùng lại. */
export function once<T>(make: () => T): () => T {
  let made: { value: T } | null = null
  return () => (made ??= { value: make() }).value
}
