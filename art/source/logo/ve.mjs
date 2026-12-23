// node ve.mjs (chạy trong thư mục này): vẽ logo, biểu tượng và ảnh chia sẻ; ảnh dùng trong web ghi vào apps/web/public
import { createRequire } from 'module'; import fs from 'fs'
const { chromium } = createRequire(new URL('../../../apps/web/package.json', import.meta.url))('@playwright/test')
const I = '#2B2350'
export const tui = `<g stroke="${I}" stroke-width="15" stroke-linejoin="round" stroke-linecap="round">
<path fill="#FF7A1A" d="M186 190C140 150 146 104 176 78c2 22 12 34 24 38 0-44 26-82 74-100-6 34 10 50 28 68 8-8 12-18 12-30 36 34 46 88 12 136z"/>
<path fill="#FFC93C" stroke="none" d="M208 190c-20-24-14-48 2-62 4 12 10 16 18 18 0-28 14-48 36-60 0 24 12 34 24 48 6-4 8-8 10-14 18 24 18 48 4 70z"/>
<path fill="#F0416F" d="M196 222C122 262 78 326 84 392c6 58 66 82 172 82s166-24 172-82c6-66-38-130-112-170z"/>
<path fill="#FF8FA9" stroke="none" d="M182 256c-42 28-68 66-74 106-2 12 14 16 18 4 12-36 34-64 66-88 16-12 6-32-10-22z"/>
<path fill="#D62B5B" d="M168 168c22 14 40 14 56 0 12 12 22 12 32 0 10 12 20 12 32 0 16 14 34 14 56 0l-26 50H194z"/>
<rect fill="#FFB829" x="180" y="200" width="152" height="34" rx="17"/>
<path fill="none" stroke-width="17" d="M172 318l36 20-36 20M340 318l-36 20 36 20"/>
<path fill="${I}" d="M222 384c10-22 58-22 68 0 6 26-10 42-34 42s-40-16-34-42z"/><path fill="#FF8FA9" stroke="none" d="M236 408c10-10 30-10 40 0-4 8-12 11-20 11s-16-3-20-11z"/>
<path fill="#7FE0FF" stroke-width="11" d="M392 236c18 26 26 38 26 50a26 26 0 0 1-52 0c0-12 8-24 26-50z"/></g>
<g fill="#FF8FA9"><ellipse cx="158" cy="386" rx="22" ry="13"/><ellipse cx="354" cy="386" rx="22" ry="13"/></g>`
const nen = `<defs><radialGradient id="n" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#2F6FA8"/><stop offset=".55" stop-color="#1F3F82"/><stop offset="1" stop-color="#14265A"/></radialGradient></defs>`
const icon = (rx, k = .86) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${nen}<rect width="512" height="512" rx="${rx}" fill="url(#n)"/><g transform="translate(256 ${256 + 6}) scale(${k}) translate(-256 -246)">${tui}</g></svg>`
fs.writeFileSync('icon.svg', icon(116))
const WEB = '../../../apps/web/public/'
/** Biểu tượng tab: nét to, bớt chi tiết để 16 điểm ảnh vẫn rõ, nền trong suốt. */
const nho = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="${I}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#FF8A1F" d="M22 25c-7-6-6-13-1-17 1 3 2 4 4 5C25 7 29 3 35 2c-1 5 2 7 5 10 2-1 2-3 2-4 6 5 6 12 1 17z"/><path fill="#FFD23F" stroke="none" d="M27 24c-3-4-1-8 1-9 1 2 2 2 3 2 0-3 1-5 4-7 0 4 5 6 3 14z"/><path fill="#F0416F" d="M23 27C11 33 4 42 5 51c1 8 13 11 27 11s26-3 27-11c1-9-6-18-18-24z"/><path fill="#FFB829" d="M22 24h20v5H22z"/><path fill="none" stroke-width="4.500" d="M17 40l6 4-6 4M47 40l-6 4 6 4"/></g><ellipse cx="32" cy="51" rx="5" ry="5.500" fill="${I}"/></svg>`
fs.writeFileSync(WEB + 'favicon.svg', nho)
const font = fs.readFileSync('../../../apps/web/src/assets/fonts/fredoka-vi.woff2').toString('base64')
const b = await chromium.launch({ channel: 'msedge' }); const p = await b.newPage()
const shot = async (html, w, h, path, trong = true) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font});font-weight:300 700}*{margin:0;box-sizing:border-box}svg{display:block}body{width:${w}px;height:${h}px;overflow:hidden}</style>${html}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path, omitBackground: trong }) }
const at = (s, n) => s.replace('<svg ', `<svg width="${n}" height="${n}" `)
for (const [n, f, s] of [[1024, 'logo-1024.png', icon(116)], [1024, 'logo-vuong-1024.png', icon(0, .74)], [180, WEB + 'apple-touch-icon.png', icon(0, .8)], [192, WEB + 'icon-192.png', icon(116)], [512, WEB + 'icon-512.png', icon(116)], [512, WEB + 'icon-vuong-512.png', icon(0, .66)]]) await shot(at(s, n), n, n, f)
const chu = (s) => `<div style="font:700 ${s}px/1.15 F;color:#FFD26B;text-shadow:0 ${s * .055}px 0 #A35A00;white-space:nowrap">Cháy Túi</div>`
const tuiSvg = (n) => `<svg width="${n}" height="${n}" viewBox="60 0 392 490">${tui}</svg>`
await shot(`<div style="display:flex;align-items:center;gap:36px;padding:20px 40px;height:460px">${tuiSvg(400)}${chu(230)}</div>`, 1480, 460, 'logo-ngang.png')
await shot(`<div style="width:1200px;height:630px;background:radial-gradient(circle at 50% 40%,#2F6FA8,#1F3F82 55%,#14265A);display:flex;align-items:center;justify-content:center;gap:34px">${tuiSvg(400)}<div>${chu(158)}<div style="font:500 32px/1.3 F;color:#fff;margin-top:22px">Bạn bè là nhất thời,<br>tiền thuê là mãi mãi.</div></div></div>`, 1200, 630, WEB + 'chia-se.png', false)
await b.close()
