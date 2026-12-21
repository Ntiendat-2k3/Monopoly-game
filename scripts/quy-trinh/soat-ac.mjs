// quy-trinh bản riêng Bến Đèn 1.0.0 (dựa trên quy-trinh 0.1.1 của datnt-dev-web/wf-claude, bỏ phần giao việc TaskFlow)
// Soát AC: mỗi AC kiểm tự động trong spec phải có test mang mã CN-xx/AC-yy; mỗi YC hiệu lực của CN
// (theo docs/wiki.md) phải có AC ghi nguồn; AC đã bỏ không còn test.
// Test todo: dòng có `.todo(`, `.fixme(` hoặc `.skip(` (Vitest dùng it.todo, Playwright dùng test.fixme).
// Cách gọi: node scripts/quy-trinh/soat-ac.mjs [--plan | --ma-tran] [CN-xx …]
//   --plan: test todo tính là đã phủ · --ma-tran: in bảng truy vết, không soát · --version: in phiên bản
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const VERSION = '1.0.0';

const CONFIG_PATH = join('.claude', 'quy-trinh.json');

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

/** Thư mục gần nhất (đi ngược lên) có `.claude/quy-trinh.json`, để chạy được từ thư mục con như `backend/` */
export function findRepoRoot(startDir) {
  let dir = resolve(startDir);
  for (;;) {
    if (existsSync(join(dir, CONFIG_PATH))) return dir;
    const parent = dirname(dir);
    if (parent === dir) {
      throw new ConfigError(`Không thấy ${CONFIG_PATH.replace(/\\/g, '/')}: repo chưa cài quy trình.`);
    }
    dir = parent;
  }
}

function fail(message) {
  throw new ConfigError(`quy-trinh.json: ${message}`);
}

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

export function loadConfig(rootDir) {
  let config;
  try {
    config = JSON.parse(readFileSync(join(rootDir, CONFIG_PATH), 'utf8'));
  } catch (error) {
    fail(`không đọc được (${error.message})`);
  }
  if (!config || typeof config !== 'object') fail('phải là một đối tượng JSON');

  if (!isNonEmptyString(config.baseBranch)) fail('thiếu "baseBranch"');
  if (!Array.isArray(config.automatedChecks) || config.automatedChecks.length === 0 || !config.automatedChecks.every(isNonEmptyString)) {
    fail('"automatedChecks" phải là mảng chuỗi, không rỗng');
  }
  if (!Array.isArray(config.testFiles) || config.testFiles.length === 0) fail('thiếu "testFiles"');
  config.testFiles.forEach((entry, i) => {
    if (!isNonEmptyString(entry?.glob)) fail(`"testFiles[${i}].glob" phải là chuỗi không rỗng`);
    if (!isNonEmptyString(entry.todo) || !entry.todo.includes('{name}')) {
      fail(`"testFiles[${i}].todo" phải chứa {name}`);
    }
  });
  if (!isNonEmptyString(config.commands?.test)) fail('thiếu "commands.test"');
  return config;
}

export class SpecError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SpecError';
  }
}

const AC_CODE = /^AC-\d{2,}$/;
// `Chờ (API)`: AC đã chốt nhưng lần làm sau mới có test. `Không (bỏ, DY-02)`: AC bỏ theo lần đổi yêu cầu DY-02.
const PENDING = /^Chờ \((.+)\)$/;
const DROPPED_AC = /^Không \(bỏ, (DY-\d+)\)/;

/** Tách một dòng bảng markdown thành ô; `\|` là dấu gạch đứng trong ô, không phải ranh giới cột */
function splitRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return trimmed.split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, '|').trim());
}

/**
 * Bảng markdown đầu tiên có đủ các cột `required`. Trả về các dòng dưới dạng đối tượng
 * tên cột → nội dung ô (cột không có thì là chuỗi rỗng), hoặc null khi không thấy bảng.
 */
function readTable(markdown, required) {
  // NFC để so được tên cột dù file lưu ở dạng tách dấu
  const lines = markdown.normalize('NFC').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) continue;
    const header = splitRow(lines[i]);
    if (!required.every((name) => header.includes(name))) continue;
    const rows = [];
    for (let j = i + 1; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const cells = splitRow(lines[j]);
      rows.push((name) => {
        const col = header.indexOf(name);
        return col === -1 ? '' : (cells[col] ?? '');
      });
    }
    return rows;
  }
  return null;
}

export function parseAcTable(markdown) {
  const rows = readTable(markdown, ['Mã', 'Kiểm bằng']);
  if (!rows) throw new SpecError('Không thấy bảng AC (bảng có cột "Mã" và "Kiểm bằng")');
  return rows
    .filter((cell) => AC_CODE.test(cell('Mã')))
    .map((cell) => ({ code: cell('Mã'), kind: cell('Loại'), check: cell('Kiểm bằng'), source: cell('Nguồn'), result: cell('Kết quả') }));
}

const YC_CODE = /^YC-\d{2,}$/;
const YC_REF = /\bYC-\d{2,}\b/g;
const CN_CODE = /^CN-\d{2,}$/;
const REPLACED = /^Thay bởi (YC-\d{2,}) \((DY-\d+)\)/;
const DROPPED_YC = /^Bỏ \((DY-\d+)\)/;

/** Bảng YC của wiki. Wiki cũ chưa có cột "Trạng thái" thì mọi YC là hiệu lực. */
export function parseYcTable(markdown) {
  const rows = readTable(markdown, ['Mã', 'Lời khách (trích)']) ?? [];
  return rows
    .filter((cell) => YC_CODE.test(cell('Mã')))
    .map((cell) => {
      const status = cell('Trạng thái');
      const replaced = REPLACED.exec(status);
      if (replaced) return { code: cell('Mã'), status: 'replaced', by: replaced[1], change: replaced[2] };
      const dropped = DROPPED_YC.exec(status);
      if (dropped) return { code: cell('Mã'), status: 'dropped', by: null, change: dropped[1] };
      return { code: cell('Mã'), status: 'active', by: null, change: null };
    });
}

/** Bảng chức năng của wiki: mã CN, tên, các YC nguồn. */
export function parseCnTable(markdown) {
  const rows = readTable(markdown, ['Mã', 'Tên', 'YC nguồn']) ?? [];
  return rows
    .filter((cell) => CN_CODE.test(cell('Mã')))
    .map((cell) => ({
      code: cell('Mã'),
      name: cell('Tên'),
      yc: cell('YC nguồn').match(YC_REF) ?? [],
    }));
}

const PLAN_TASK = /^### Task (P\d+\.\d+):/;
const COVERS = /^\*\*Phủ:\*\*(.*)$/;

/** AC → các task phủ nó trong plan.md. */
export function parsePlanCoverage(markdown) {
  const coverage = new Map();
  let task = null;
  for (const line of markdown.normalize('NFC').split(/\r?\n/)) {
    if (line.startsWith('## ')) {
      task = null;
      continue;
    }
    const head = PLAN_TASK.exec(line);
    if (head) {
      task = head[1];
      continue;
    }
    const covers = task && COVERS.exec(line.trim());
    if (!covers) continue;
    for (const code of covers[1].match(/\bAC-\d{2,}\b/g) ?? []) {
      const list = coverage.get(code) ?? [];
      list.push({ task });
      coverage.set(code, list);
    }
    // Chỉ dòng Phủ ngay dưới tiêu đề task được tính
    task = null;
  }
  return coverage;
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function classifyCheck(check, automatedChecks) {
  const value = check.trim();
  const pending = PENDING.exec(value);
  if (pending) return { type: 'pending', planned: pending[1] };
  const dropped = DROPPED_AC.exec(value);
  if (dropped) return { type: 'dropped', change: dropped[1] };
  if (/^(Không|Tay)/.test(value)) return { type: 'skip' };
  // Khớp trọn chữ: "API (ma trận quyền)" là API, còn "APIX" thì không
  const auto = automatedChecks.some((name) => new RegExp(`^${escapeRegExp(name)}(\\s|\\(|$)`).test(value));
  return auto ? { type: 'auto' } : { type: 'skip' };
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build']);

// Glob kiểu posix tính từ gốc repo: "**/" là không hoặc nhiều thư mục, "*" và "?" không vượt qua "/"
export function globToRegExp(glob) {
  let source = '';
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (glob.startsWith('**/', i)) {
      source += '(?:.*/)?';
      i += 2;
    } else if (glob.startsWith('**', i)) {
      source += '.*';
      i += 1;
    } else if (char === '*') {
      source += '[^/]*';
    } else if (char === '?') {
      source += '[^/]';
    } else {
      source += escapeRegExp(char);
    }
  }
  return new RegExp(`^${source}$`);
}

/** Tự duyệt thư mục để cắt hẳn node_modules: duyệt đệ quy cả cây rồi mới lọc thì rất chậm ở repo lớn */
function walk(rootDir, relDir, out) {
  for (const entry of readdirSync(join(rootDir, relDir), { withFileTypes: true })) {
    const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(rootDir, rel, out);
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
  return out;
}

export function listTestFiles(rootDir, testFiles) {
  const patterns = testFiles.map((entry) => globToRegExp(entry.glob));
  return walk(rootDir, '', [])
    .filter((file) => patterns.some((re) => re.test(file)))
    .sort();
}

// Mã AC chỉ nằm trong chú thích không phải là test.
const COMMENT_LINE = /^\s*(\/\/|\/\*|\*|#)/;

// Formatter hay đẩy tên todo dài xuống dòng riêng, nên xét cả dòng mở lời gọi ngay trước đó.
const TODO_CALL = /\.(todo|fixme|skip)\(/;
const TODO_OPEN = /\.(todo|fixme|skip)\($/;

function isTodo(lines, index) {
  if (TODO_CALL.test(lines[index])) return true;
  for (let i = index - 1; i >= 0; i -= 1) {
    const prev = lines[i].trim();
    if (prev) return TODO_OPEN.test(prev);
  }
  return false;
}

export function scanTestRefs(rootDir, files, cn) {
  const pattern = new RegExp(`\\b${escapeRegExp(cn)}/(AC-\\d{2,})\\b`, 'g');
  const refs = new Map();
  for (const file of files) {
    const lines = readFileSync(join(rootDir, file), 'utf8').normalize('NFC').split(/\r?\n/);
    lines.forEach((text, index) => {
      if (COMMENT_LINE.test(text)) return;
      for (const match of text.matchAll(pattern)) {
        const list = refs.get(match[1]) ?? [];
        list.push({ file, line: index + 1, todo: isTodo(lines, index) });
        refs.set(match[1], list);
      }
    });
  }
  return refs;
}

const CN_DIR = /^(CN-\d{2,})(-|$)/;
const CN_ARG = /^CN-\d{2,}$/;
const CN_ROOT = join('docs', 'chuc-nang');

export function listCnDirs(rootDir) {
  const base = join(rootDir, CN_ROOT);
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && CN_DIR.test(entry.name))
    .map((entry) => {
      const dir = join(base, entry.name);
      return { cn: CN_DIR.exec(entry.name)[1], dir, hasPlan: existsSync(join(dir, 'plan.md')), hasSpec: existsSync(join(dir, 'spec.md')) };
    })
    .sort((a, b) => a.cn.localeCompare(b.cn));
}

const WIKI_PATH = join('docs', 'wiki.md');

/** Bảng YC và bảng CN của docs/wiki.md, hoặc null khi dự án chưa có wiki */
export function loadWiki(rootDir) {
  const path = join(rootDir, WIKI_PATH);
  if (!existsSync(path)) return null;
  const markdown = readFileSync(path, 'utf8');
  return { yc: parseYcTable(markdown), cn: parseCnTable(markdown) };
}

function readSpec(dir, cn) {
  const specPath = join(dir, 'spec.md');
  if (!existsSync(specPath)) throw new SpecError(`${cn}: không có spec.md trong ${dir}`);
  const markdown = readFileSync(specPath, 'utf8');
  try {
    return { markdown, acs: parseAcTable(markdown) };
  } catch (error) {
    if (error instanceof SpecError) throw new SpecError(`${cn}: ${error.message}`);
    throw error;
  }
}

const finding = (kind, ac, text) => ({ kind, ac, text });

/** AC đã bỏ, hoặc sắp bỏ (`Chờ (bỏ)`), không còn phủ YC và được ghi nguồn YC cũ */
const isLeaving = (kind) => kind.type === 'dropped' || (kind.type === 'pending' && kind.planned === 'bỏ');

/** Dòng của CN trong bảng chức năng và trạng thái từng YC; null khi không có wiki hay CN không có dòng */
function ycContext(wiki, cn) {
  const row = wiki?.cn.find((r) => r.code === cn);
  return row ? { row, ycByCode: new Map(wiki.yc.map((y) => [y.code, y])) } : null;
}

function uncoveredYc({ row, ycByCode }, liveAcs) {
  const cited = new Set(liveAcs.flatMap((ac) => ac.source.match(YC_REF) ?? []));
  return row.yc.filter((code) => (ycByCode.get(code)?.status ?? 'active') === 'active' && !cited.has(code));
}

function checkYc(context, acs, automatedChecks) {
  if (!context) return [];
  const stale = (y) => (y.status === 'replaced' ? `đã thay bởi ${y.by} (${y.change})` : `đã bỏ (${y.change})`);
  const isStale = (code) => {
    const y = context.ycByCode.get(code);
    return y && y.status !== 'active' ? y : null;
  };
  const errors = [];
  for (const code of context.row.yc) {
    const y = isStale(code);
    if (y) errors.push(finding('YC CŨ', code, `: bảng chức năng còn ghi ${code}, ${stale(y)}`));
  }
  const live = acs.filter((ac) => !isLeaving(classifyCheck(ac.check, automatedChecks)));
  for (const ac of live) {
    for (const code of ac.source.match(YC_REF) ?? []) {
      const y = isStale(code);
      if (y) errors.push(finding('YC CŨ', ac.code, `: nguồn ${code} ${stale(y)}`));
    }
  }
  for (const code of uncoveredYc(context, live)) errors.push(finding('YC THIẾU', code, `: chưa có AC nào ghi nguồn ${code}`));
  return errors;
}

export function checkCn({ rootDir, dir, cn, config, planMode, wiki = null }) {
  const { acs } = readSpec(dir, cn);
  const refs = scanTestRefs(rootDir, listTestFiles(rootDir, config.testFiles), cn);
  const errors = [];
  const notes = [];

  for (const { code, check } of acs) {
    const kind = classifyCheck(check, config.automatedChecks);
    const found = refs.get(code) ?? [];
    if (kind.type === 'pending') {
      notes.push(finding('CHỜ', code, `: chờ làm (${kind.planned})`));
    } else if (kind.type === 'dropped') {
      if (found.length > 0) {
        errors.push(finding('ĐÃ BỎ', code, `: AC đã bỏ (${kind.change}) nhưng còn test ở ${found[0].file}:${found[0].line}`));
      }
    } else if (kind.type === 'auto') {
      if (found.length === 0) {
        errors.push(finding('THIẾU', code, ` (${check}): chưa có test`));
      } else if (!planMode && found.every((ref) => ref.todo)) {
        for (const ref of found) errors.push(finding('CÒN TODO', code, `: còn todo ở ${ref.file}:${ref.line}`));
      }
    }
  }
  const known = new Set(acs.map((ac) => ac.code));
  for (const [code, found] of refs) {
    if (!known.has(code)) {
      errors.push(finding('THỪA', code, `: có test ở ${found[0].file}:${found[0].line} nhưng spec không có AC này`));
    }
  }
  errors.push(...checkYc(ycContext(wiki, cn), acs, config.automatedChecks));
  return { cn, errors, notes };
}

const TRACE_HEAD = ['| Nguồn | AC | Loại | Kiểm bằng | Task | Test | Kết quả |', '| --- | --- | --- | --- | --- | --- | --- |'];
const traceRow = (cells) => `| ${cells.map((cell) => (cell === '' ? '—' : cell.replace(/\|/g, '\\|'))).join(' | ')} |`;

/** Bảng truy vết của một CN (markdown): Nguồn → AC → task trong plan → test → kết quả; không soát */
export function traceCn({ rootDir, dir, cn, config, wiki = null }) {
  const { markdown, acs } = readSpec(dir, cn);
  const spec = markdown.normalize('NFC');
  const refs = scanTestRefs(rootDir, listTestFiles(rootDir, config.testFiles), cn);
  const planPath = join(dir, 'plan.md');
  const coverage = existsSync(planPath) ? parsePlanCoverage(readFileSync(planPath, 'utf8')) : new Map();
  const context = ycContext(wiki, cn);

  const name = context?.row.name || (new RegExp(`^# ${cn} · (.+?)(?:: Spec)?$`, 'm').exec(spec)?.[1] ?? '');
  const lines = [`${cn}${name ? ` · ${name}` : ''}`, '', ...TRACE_HEAD];
  for (const ac of acs) {
    const tasks = (coverage.get(ac.code) ?? []).map((t) => t.task).join(', ');
    const tests = (refs.get(ac.code) ?? []).map((ref) => `${ref.todo ? 'todo · ' : ''}${ref.file}:${ref.line}`).join(', ');
    lines.push(traceRow([ac.source, ac.code, ac.kind, ac.check, tasks, tests, ac.result]));
  }
  if (context) {
    const live = acs.filter((ac) => !isLeaving(classifyCheck(ac.check, config.automatedChecks)));
    for (const code of uncoveredYc(context, live)) lines.push(traceRow([code, '', '', '', '', '', 'chưa có AC']));
  }
  return lines.join('\n');
}

function formatFinding(cn, { kind, ac, text }) {
  // text bắt đầu bằng ": …" hoặc " (API): …", nối thẳng sau mã
  return `${kind.padEnd(9)} ${cn}/${ac}${text}`;
}

const FLAGS = new Set(['--plan', '--ma-tran']);

export function main(argv, io) {
  const planMode = argv.includes('--plan');
  const traceMode = argv.includes('--ma-tran');
  if (argv.includes('--version')) {
    io.out(VERSION);
    return 0;
  }
  const wanted = argv.filter((arg) => !FLAGS.has(arg));
  const bad = wanted.find((arg) => !CN_ARG.test(arg));
  if (bad) {
    io.err(`Tham số lạ: ${bad}. Cách gọi: node scripts/quy-trinh/soat-ac.mjs [--plan | --ma-tran] [CN-xx …]`);
    return 2;
  }
  try {
    const rootDir = findRepoRoot(io.cwd);
    const config = loadConfig(rootDir);
    const wiki = loadWiki(rootDir);
    const dirs = listCnDirs(rootDir);
    let targets;
    if (wanted.length > 0) {
      targets = wanted.map((cn) => {
        const target = dirs.find((d) => d.cn === cn);
        if (!target) throw new SpecError(`${cn}: không có thư mục ${CN_ROOT.replace(/\\/g, '/')}/${cn}-…`);
        return target;
      });
    } else if (traceMode) {
      // Bảng truy vết xem được cả CN chưa có plan
      targets = dirs.filter((d) => d.hasSpec);
    } else {
      targets = dirs.filter((d) => d.hasPlan);
      if (targets.length === 0) {
        io.out('Soát AC: không có CN nào có plan.md');
        return 0;
      }
    }
    if (traceMode) {
      if (targets.length === 0) io.out('Bảng truy vết: không có CN nào có spec.md');
      targets.forEach((target, i) => {
        if (i > 0) io.out('');
        for (const line of traceCn({ rootDir, dir: target.dir, cn: target.cn, config, wiki }).split('\n')) io.out(line);
      });
      return 0;
    }
    let errorCount = 0;
    for (const target of targets) {
      const result = checkCn({ rootDir, dir: target.dir, cn: target.cn, config, planMode, wiki });
      for (const f of result.errors) io.out(formatFinding(result.cn, f));
      for (const f of result.notes) io.out(formatFinding(result.cn, f));
      errorCount += result.errors.length;
    }
    io.out(`Soát AC: ${targets.length} CN, ${errorCount === 0 ? 'đạt' : `${errorCount} lỗi`}`);
    return errorCount === 0 ? 0 : 1;
  } catch (error) {
    if (error instanceof ConfigError || error instanceof SpecError) {
      io.err(error.message);
      return 2;
    }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2), {
    out: (line) => process.stdout.write(`${line}\n`),
    err: (line) => process.stderr.write(`${line}\n`),
    cwd: process.cwd(),
  });
}
