import { defineConfig } from '@playwright/test'

/**
 * Chạy bằng Edge/Chrome có sẵn trên máy (không cần tải trình duyệt của Playwright).
 * Đổi PW_CHANNEL=chrome nếu muốn.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  // Các test dùng chung tài khoản thử (dev:Kinh, dev:Muc): chạy song song thì nút Chơi tiếp lẫn ván của test khác.
  workers: 1,
  use: {
    baseURL: 'http://localhost:5173',
    // Trình duyệt thử vẽ bằng CPU: bỏ hoạt ảnh cho khỏi quá giờ. CN-02/AC-07 vẫn chạy đủ hoạt ảnh.
    contextOptions: { reducedMotion: 'reduce' },
    // Trình duyệt thử vẽ bằng CPU nên chơi bằng hình cũ cho nhanh; `E2E_LOOK=v2` chạy cả bộ bằng hình mới. look.spec.ts kiểm mặc định.
    // Bài thử tự bấm Kết thúc lượt, không cần mẹo ván đầu; CN-28/AC-10, AC-17 bật lại để kiểm riêng.
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:5173', localStorage: [{ name: 'benden.autoEnd', value: '0' }, { name: 'benden.tips', value: 'all' }, { name: 'chaytui.v2', value: process.env.E2E_LOOK === 'v2' ? '1' : '0' }] }] },
    channel: process.env.PW_CHANNEL ?? 'msedge',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: [
    {
      command: 'pnpm --filter @benden/server e2e',
      // Colyseus tự nạp `.env` ở gốc repo; biến đặt sẵn (kể cả rỗng) thì không bị ghi đè.
      // Test luôn đăng nhập thử theo tên, và chỉ dùng cơ sở dữ liệu khi shell đặt rõ.
      env: { SUPABASE_URL: '', DATABASE_URL: process.env.DATABASE_URL ?? '' },
      // Cổng dựng sẵn tình huống, mở sau cổng của ván (apps/server/src/e2e.ts).
      port: 2568,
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
