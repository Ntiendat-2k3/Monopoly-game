import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Bản thật phải biết địa chỉ máy chủ; thiếu thì trang sẽ gọi về localhost (CN-21, BR-CN21-02).
  if (command === 'build' && mode === 'production' && !loadEnv(mode, process.cwd(), 'VITE_').VITE_SERVER_URL) {
    throw new Error('Thiếu VITE_SERVER_URL khi build bản thật')
  }
  return {
    plugins: [react()],
    build: {
      // three nằm riêng: đổi code game thì người chơi cũ không phải tải lại nó, và trình duyệt chạy nó thành một nhịp riêng.
      rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } } },
      // Vượt 500 KB chỉ có three, đã tách và tải ngầm.
      chunkSizeWarningLimit: 800,
    },
  }
})
