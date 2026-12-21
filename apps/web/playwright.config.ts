import { defineConfig } from '@playwright/test'

/**
 * Chạy bằng Edge/Chrome có sẵn trên máy (không cần tải trình duyệt của Playwright).
 * Đổi PW_CHANNEL=chrome nếu muốn.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:5173',
    channel: process.env.PW_CHANNEL ?? 'msedge',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: [
    {
      command: 'pnpm --filter @benden/server start',
      port: 2567,
      reuseExistingServer: true,
      cwd: '../..',
    },
    {
      command: 'pnpm dev --port 5173 --strictPort',
      port: 5173,
      reuseExistingServer: true,
    },
  ],
})
