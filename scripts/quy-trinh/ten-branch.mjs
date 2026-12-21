#!/usr/bin/env node
// Tên branch theo quy trình riêng của Bến Đèn (không dùng mã việc TaskFlow):
//   node scripts/quy-trinh/ten-branch.mjs feature CN-03 "Mua đất và đấu giá kín"  → feature/CN-03-mua-dat-va-dau-gia-kin
//   node scripts/quy-trinh/ten-branch.mjs fix "Quân nhảy sai ô khi tung đôi"        → fix/quan-nhay-sai-o-khi-tung-doi
//   node scripts/quy-trinh/ten-branch.mjs docs "Đợt A luật"                         → docs/dot-a-luat
//   node scripts/quy-trinh/ten-branch.mjs slug "Mua đất"                            → mua-dat
// Tối đa 50 ký tự.
import { pathToFileURL } from 'node:url';

const MAX_BRANCH_LENGTH = 50;
const PREFIXES = ['feature', 'fix', 'docs'];
const CN_CODE = /^CN-\d{2,}$/;

/** Bỏ dấu tiếng Việt, chữ thường, ký tự lạ thành "-" */
export function slugify(title) {
  return title
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function branchName(prefix, cn, title) {
  const base = cn ? `${prefix}/${cn}` : prefix;
  const slug = slugify(title);
  if (!slug) return base;
  return `${base}${cn ? '-' : '/'}${slug}`.slice(0, MAX_BRANCH_LENGTH).replace(/-+$/, '');
}

const USAGE = 'Cách dùng: node ten-branch.mjs <feature|fix|docs> [CN-xx] <tiêu đề…>\n           node ten-branch.mjs slug <tên…>\n';

function main(argv) {
  if (argv[0] === 'slug') {
    const slug = slugify(argv.slice(1).join(' '));
    if (!slug) {
      process.stderr.write(USAGE);
      return 2;
    }
    process.stdout.write(`${slug}\n`);
    return 0;
  }
  const [prefix, ...rest] = argv;
  const cn = CN_CODE.test(rest[0] ?? '') ? rest.shift() : null;
  if (!PREFIXES.includes(prefix) || rest.length === 0 || !slugify(rest.join(' '))) {
    process.stderr.write(USAGE);
    return 2;
  }
  process.stdout.write(`${branchName(prefix, cn, rest.join(' '))}\n`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)));
}
