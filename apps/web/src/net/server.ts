/** Địa chỉ máy chủ; máy phát triển thì cùng tên máy, cổng 2567. */
export const SERVER_URL: string = import.meta.env.VITE_SERVER_URL ?? `http://${location.hostname}:2567`
