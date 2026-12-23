export type MailLink = { tokenHash: string } | { failed: true } | null

/**
 * Link trong thư đăng nhập mở thẳng trang game với `#token_hash=…&type=email` (mẫu thư: `supabase/templates/dang-nhap.html`).
 * Nằm sau dấu # nên không lẫn với `?room=` và không gửi lên máy chủ web. Kiểu link cũ của Supabase báo lỗi bằng `#error=…`.
 */
export function readMailLink(hash: string): MailLink {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const tokenHash = params.get('token_hash')
  if (tokenHash && params.get('type') === 'email') return { tokenHash }
  return params.has('error') || params.has('error_code') ? { failed: true } : null
}

/** Lời báo khi không gửi được thư, theo mã lỗi của Supabase. */
export function sendFailure(code: string | undefined): string {
  if (code === 'over_email_send_rate_limit') return 'Vừa gửi thư xong, chờ một lát rồi gửi lại nhé'
  if (code === 'email_address_not_authorized') return 'Chưa gửi được thư tới email này. Đăng nhập bằng Google giúp nhé'
  if (code === 'email_address_invalid') return 'Email này trông không đúng, xem lại giúp nhé'
  return 'Chưa gửi được link, thử lại'
}
