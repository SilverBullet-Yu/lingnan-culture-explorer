/* 分发核查：按当前 vite.config.js 构建到全新隔离目录，逐项核对分发面。
   运行：node scripts/verify-build-assets.mjs --out <全新输出目录>
   安全约定：输出目录必须是全新目录——已存在（含空目录、残留产物）、public 内、dist 内、
     工程根及其祖先、经由符号链接/junction 的路径，一律拒绝且不写入、不清空、不删除。
     构建以 emptyOutDir:false 运行，目录由脚本在构建前原子创建。
   核查项：
     1) 已排除件不进入产物（A 组 6 件 + B 组退役件，按精确路径与文件名两种口径查）；
     2) 正向对照：public/ 中除排除项外的每一件都在产物中且字节一致；必需图片 / 主站 seed / 四张英歌复用图齐备；
     3) 两组排除图片均无引用（否则构建前即失败，避免上线后裂图）；
     4) public/ 源目录构建前后逐字节不变（原件保留，不移动不删除）；
     5) 原有 dist/ 构建前后不被写入；
     6) 主站 bundle 正常生成。 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import {
  PUBLIC_BUILD_EXCLUDE,
  isExcluded,
  PUBLIC_BUILD_EXCLUDE_CONFIRMED,
  PUBLIC_BUILD_EXCLUDE_RETIRED,
} from './build-public-filter.mjs';
import { createFreshOutDir } from './build-safe-outdir.mjs';

var here = dirname(fileURLToPath(import.meta.url));
var root = resolve(here, '..');
var publicDir = join(root, 'public');
var distDir = join(root, 'dist');

function argValue(name) {
  var i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}

/* 目录清单：相对路径 → sha256（用于逐字节比对） */
function manifest(dir) {
  var map = new Map();
  if (!existsSync(dir)) return map;
  (function walk(d) {
    readdirSync(d, { withFileTypes: true }).forEach(function (entry) {
      var full = join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else map.set(relative(dir, full).split(sep).join('/'), createHash('sha256').update(readFileSync(full)).digest('hex'));
    });
  })(dir);
  return map;
}

function diff(a, b) {
  var out = [];
  a.forEach(function (v, k) {
    if (!b.has(k)) out.push('缺失 ' + k);
    else if (b.get(k) !== v) out.push('变更 ' + k);
  });
  b.forEach(function (v, k) { if (!a.has(k)) out.push('新增 ' + k); });
  return out.sort();
}

/* 收集活代码文件（入口 HTML、种子 JSON、主站 src、工坊与建筑嵌入页），用于「退役件是否还有加载路径引用」核查 */
function collectLiveCodeFiles() {
  var files = [];
  [join(root, 'index.html'), join(root, 'food-quiz.html'),
    join(publicDir, 'assets', 'seed-data.json')].forEach(function (f) {
    if (existsSync(f)) files.push(f);
  });
  function walk(d) {
    if (!existsSync(d)) return;
    readdirSync(d, { withFileTypes: true }).forEach(function (entry) {
      var full = join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|mjs|css|html|json)$/i.test(entry.name)) files.push(full);
    });
  }
  /* 主站源码、工坊子应用、广州建筑嵌入页都可能引用 public/assets/ 下的素材 */
  [join(root, 'src'), join(publicDir, 'workshop'), join(publicDir, 'architecture')].forEach(walk);
  return files;
}

var LIVE_CODE_FILES = collectLiveCodeFiles();
console.log('[verify] 活代码扫描 ' + LIVE_CODE_FILES.length + ' 件（根入口、种子、src、工坊与建筑嵌入页）');

/* 按文件名检查路径、拼接片段和角标映射。 */
function findExcludedReferences() {
  const names = PUBLIC_BUILD_EXCLUDE.map(path => path.split('/').pop().toLowerCase());
  const hits = [];
  for (const file of LIVE_CODE_FILES) {
    const text = readFileSync(file, 'utf8').toLowerCase();
    for (const name of names) {
      if (text.includes(name)) hits.push(name + ' → ' + relative(root, file));
    }
  }
  return hits;
}

var outArg = argValue('--out');
if (!outArg) {
  console.error('用法：node scripts/verify-build-assets.mjs --out <全新输出目录>');
  process.exit(2);
}

console.log('[verify] A 组（用户确认未展示，固定 ' + PUBLIC_BUILD_EXCLUDE_CONFIRMED.length + ' 件）：' + PUBLIC_BUILD_EXCLUDE_CONFIRMED.join('、'));
console.log('[verify] B 组（已退役、无加载路径引用，' + PUBLIC_BUILD_EXCLUDE_RETIRED.length + ' 件）：' + PUBLIC_BUILD_EXCLUDE_RETIRED.join('、'));

const excludedHits = findExcludedReferences();
if (excludedHits.length) {
  console.error('[verify] 已拒绝构建，正式源码仍引用排除图片', excludedHits);
  process.exit(2);
}

/* 安全守卫 + 原子创建全新输出目录；被拒绝时不做任何写入 */
var outDir;
try {
  outDir = createFreshOutDir({ outDir: outArg, root: root, publicDir: publicDir, distDir: distDir });
} catch (e) {
  console.error('[verify] 已拒绝构建：' + e.message);
  console.error('[verify] 未创建目录、未清空任何目录、未写入任何文件。');
  process.exit(2);
}
console.log('[verify] 全新输出目录（已原子创建）：' + outDir);

var publicBefore = manifest(publicDir);
var distBefore = manifest(distDir);
console.log('[verify] 构建前 public 文件数：' + publicBefore.size + '，dist 文件数：' + distBefore.size);

await build({
  root: root,
  configFile: join(root, 'vite.config.js'),
  build: { outDir: outDir, emptyOutDir: false },
});

var publicAfter = manifest(publicDir);
var distAfter = manifest(distDir);
var outFiles = manifest(outDir);

var failures = [];
function check(ok, label, detail) {
  if (ok) console.log('  [通过] ' + label);
  else {
    console.log('  [不通过] ' + label + (detail ? ' —— ' + detail : ''));
    failures.push(label);
  }
}

console.log('[verify] 核查项 1：排除件不得进入产物');
PUBLIC_BUILD_EXCLUDE.forEach(function (rel) {
  check(!outFiles.has(rel), '产物中不含 ' + rel + '（' + (PUBLIC_BUILD_EXCLUDE_CONFIRMED.indexOf(rel) >= 0 ? 'A 组' : 'B 组') + '）');
});
var excludedBase = PUBLIC_BUILD_EXCLUDE.map(function (p) { return p.split('/').pop().toLowerCase(); });
var leaked = [];
outFiles.forEach(function (v, k) {
  if (excludedBase.indexOf(k.split('/').pop().toLowerCase()) >= 0) leaked.push(k);
});
check(leaked.length === 0, '产物中不存在任何排除件同名文件', leaked.join('、'));

console.log('[verify] 核查项 2：正向对照（保留件必须齐备且字节一致）');
var missing = [];
var mismatched = [];
var excludedCount = 0;
publicBefore.forEach(function (hash, rel) {
  if (isExcluded(rel, PUBLIC_BUILD_EXCLUDE)) { excludedCount++; return; }
  if (!outFiles.has(rel)) missing.push(rel);
  else if (outFiles.get(rel) !== hash) mismatched.push(rel);
});
check(missing.length === 0, 'public 中除排除项外的 ' + (publicBefore.size - excludedCount) + ' 件全部进入产物', missing.join('、'));
check(mismatched.length === 0, '产物中保留件与源文件逐字节一致', mismatched.join('、'));

var required = [
  'assets/gz-arcade.png',
  'assets/regions/region-gz.webp',
  'assets/regions/region-cz.webp',
  'assets/regions/region-fs.webp',
  'assets/regions/region-mz.webp',
  'assets/regions/region-hk.webp',
  'assets/regions/region-mo.webp',
  'assets/opera-art.svg', 'assets/qilin-art.svg', 'assets/yulan-art.svg',
  'workshop/assets/oak.svg', 'assets/journey-map/mountains.svg',
  'yingge/assets/pn-yingge-costume.jpg', 'yingge/assets/pn-yingge-team.jpg', 'yingge/assets/yg-train.png',
  'assets/home-provincial-map.svg', 'assets/seed-data.json',
  'assets/red-sail-64.png', 'assets/red-sail-180.png', 'assets/red-sail-512.png',
  'assets/sticker-0.jpg', 'assets/sticker-8.jpg',
  'yingge/assets/pn-yingge-performance.png',
  'index.html',
];
required.forEach(function (rel) { check(outFiles.has(rel), '产物中含 ' + rel); });

check(excludedHits.length === 0, '正式源码无未展示或退役图片引用');

console.log('[verify] 核查项 4：public 源目录未被改动（原件保留）');
var pubDiff = diff(publicBefore, publicAfter);
check(pubDiff.length === 0, 'public/ 构建前后无任何增删改', pubDiff.join('、'));

console.log('[verify] 核查项 5：原 dist/ 未被写入');
var distDiff = diff(distBefore, distAfter);
check(distDiff.length === 0, 'dist/ 构建前后无任何增删改', distDiff.join('、'));

console.log('[verify] 核查项 6：主站 bundle 正常');
var hasJs = false, hasCss = false;
outFiles.forEach(function (v, k) {
  if (/\.js$/.test(k)) hasJs = true;
  if (/\.css$/.test(k)) hasCss = true;
});
check(hasJs, '产物含打包后的 js');
check(hasCss, '产物含打包后的 css');

console.log('[verify] 产物文件总数：' + outFiles.size + '（public ' + publicBefore.size + ' − 实际排除 ' + excludedCount + ' + bundle）');
if (failures.length) {
  console.error('[verify] 核查未通过，共 ' + failures.length + ' 项：');
  failures.forEach(function (f) { console.error('  - ' + f); });
  process.exit(1);
}
console.log('[verify] 全部核查通过。');
