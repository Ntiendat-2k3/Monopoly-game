import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Bản thật phải biết địa chỉ máy chủ; thiếu thì trang sẽ gọi về localhost (CN-21, BR-CN21-02).
  const server = loadEnv(mode, process.cwd(), 'VITE_').VITE_SERVER_URL
  if (command === 'build' && mode === 'production' && !server) {
    throw new Error('Thiếu VITE_SERVER_URL khi build bản thật')
  }
  // Vercel cho biết tên miền bản thật lúc build; ứng dụng nhắn tin cần địa chỉ ảnh đầy đủ.
  const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return {
    // Gói ảnh và mô hình của v2.
    assetsInclude: ['**/*.bin'],
    plugins: [
      react(),
      {
        name: 'benden-share-image',
        transformIndexHtml: () =>
          site
            ? [
                ['og:image', `https://${site}/chia-se.png`],
                ['og:image:width', '1200'],
                ['og:image:height', '630'],
              ].map(([property, content]) => ({ tag: 'meta', attrs: { property: property!, content: content! }, injectTo: 'head' as const }))
            : [],
      },
      {
        // Bắt tay sẵn với máy chủ game trong lúc tải trang: lần gọi đầu khỏi chờ DNS và TLS.
        name: 'benden-preconnect',
        transformIndexHtml: () =>
          // Hai kết nối: trang gọi không kèm cookie, SDK của Colyseus gọi có kèm.
          server ? [{}, { crossorigin: true }].map((extra) => ({ tag: 'link', attrs: { rel: 'preconnect', href: server, ...extra }, injectTo: 'head' as const })) : [],
      },
    ],
    build: {
      // three nằm riêng: đổi code game thì người chơi cũ không phải tải lại nó, và trình duyệt chạy nó thành một nhịp riêng.
      rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } } },
      // Vượt 500 KB chỉ có three, đã tách và tải ngầm.
      chunkSizeWarningLimit: 800,
    },
  }
})
