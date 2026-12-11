#!/usr/bin/env node
/**
 * 从 README.md 的「导航」章节生成知识门户数据。
 * 用法：node tools/gen-portal.js
 * 输出：assets/entries.js（由 index.html / view.html 读取）
 *
 * 设计原则：
 * 1. 不修改 README.md 及任何已有内容；
 * 2. 所有链接使用相对路径，适配 /code-record/ 这类项目级 Pages 子路径；
 * 3. 中文目录逐段做 percent-encoding，避免空格、引号、逗号等字符破坏 URL。
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const README = path.join(ROOT, 'README.md');
const OUTPUT = path.join(ROOT, 'assets', 'entries.js');
const REPO = 'https://github.com/SanMaoFan/code-record';

const CODE_EXTENSIONS = [
  'index.html', 'index.md', 'index.js', 'index.ts', 'index.tsx', 'index.vue',
  'index.jsx', 'main.js', 'main.ts', 'README.md', 'readme.md'
];

// README 中已失效、但实际内容仍存在且可确定归属的链接。
// 这里只做门户侧的映射，不改动 README.md 原文。
const ALIASES = {
  'skill/算法-二分查找': 'algorithm/二分查找法'
};

// 这些文件含 {{ }}，Jekyll 会将其当作 Liquid 标签而构建失败，已在 _config.yml 中排除。
// 门户侧改走 view.html 展示原文，保证内容仍可访问。
const JELLY_INCOMPATIBLE = new Set([
  'bug/ProTable设置多列并使用勾选框时,勾选会卡顿/README.md',
  'bug/ProFormDateRangePicker在DrawerForm中显示不全/README.md'
]);

function encodeSegments(p) {
  return p.split('/').map((seg) => (seg ? encodeURIComponent(seg) : '')).join('/');
}

function exists(p) {
  try {
    fs.accessSync(path.join(ROOT, p));
    return true;
  } catch {
    return false;
  }
}

function isDir(p) {
  try {
    return fs.statSync(path.join(ROOT, p)).isDirectory();
  } catch {
    return false;
  }
}

function resolveEntry(rawTarget) {
  let target = rawTarget.trim();
  if (target.startsWith('#')) return null; // 顶部目录锚点，不是条目

  target = target.replace(/^\/+/, '').replace(/\/+$/, '');
  if (!target) return null;

  const local = ALIASES[target] || target;
  const encoded = encodeSegments(local);

  if (isDir(local)) {
    for (const candidate of CODE_EXTENSIONS) {
      const file = path.posix.join(local, candidate);
      if (exists(file)) {
        if (candidate === 'index.html') {
          return { href: `${encoded}/`, kind: 'demo', target: file };
        }
        if (candidate === 'index.md') {
          return { href: encodeSegments(file), kind: 'doc', target: file };
        }
        if (candidate.toLowerCase() === 'readme.md') {
          if (JELLY_INCOMPATIBLE.has(file)) {
            return {
              href: `view.html?p=${encodeURIComponent(file)}`,
              kind: 'code',
              target: file
            };
          }
          return { href: encodeSegments(file), kind: 'note', target: file };
        }
        // 纯源码条目统一走代码查看页，避免浏览器直接下载或显示裸文本
        return {
          href: `view.html?p=${encodeURIComponent(file)}`,
          kind: 'code',
          target: file
        };
      }
    }
    // 目录内没有可直接展示的入口文件：展示目录中的第一个代码文件
    const files = fs.readdirSync(path.join(ROOT, local));
    const codeFile = files.find((f) => /\.(js|ts|tsx|jsx|vue|css|json|html)$/i.test(f));
    if (codeFile) {
      const file = path.posix.join(local, codeFile);
      return {
        href: `view.html?p=${encodeURIComponent(file)}`,
        kind: 'code',
        target: file
      };
    }
  }

  if (exists(local)) {
    return { href: `view.html?p=${encodeURIComponent(local)}`, kind: 'code', target: local };
  }

  // README 中链接与实际文件不一致时，仍保留入口，指向 GitHub 仓库原位，便于发现遗漏
  return {
    href: `${REPO}/tree/main/${encoded}`,
    kind: 'missing',
    target: local
  };
}

function parse() {
  const lines = fs.readFileSync(README, 'utf8').split(/\r?\n/);
  let inNav = false;
  let category = '其他';
  const entries = [];

  for (const line of lines) {
    if (/^##\s+导航/.test(line)) {
      inNav = true;
      continue;
    }
    if (!inNav) continue;
    if (/^##\s+/.test(line)) break;

    const heading = line.match(/^###\s+(.+?)\s*$/);
    if (heading) {
      category = heading[1].trim();
      continue;
    }

    const link = line.match(/^-\s+\[(.+?)\]\((.+?)\)\s*$/);
    if (!link) continue;

    const title = link[1].trim();
    const resolved = resolveEntry(link[2]);
    if (!resolved) continue;

    entries.push({
      title,
      category,
      href: resolved.href,
      kind: resolved.kind,
      path: resolved.target,
      github: `${REPO}/tree/main/${encodeSegments(resolved.target)}`
    });
  }

  return entries;
}

function main() {
  const entries = parse();
  const counts = entries.reduce((acc, e) => {
    acc[e.kind] = (acc[e.kind] || 0) + 1;
    return acc;
  }, {});
  const categories = [...new Set(entries.map((e) => e.category))];

  const payload = [
    '// 由 tools/gen-portal.js 自动生成，请勿手工编辑。',
    `// 生成时间：${new Date().toISOString()}`,
    `window.PORTAL_ENTRIES = ${JSON.stringify(entries, null, 2)};`,
    `window.PORTAL_META = ${JSON.stringify({ counts, categories, source: 'README.md' }, null, 2)};`,
    ''
  ].join('\n');

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, payload, 'utf8');

  console.log(`已生成 ${OUTPUT}`);
  console.log(`条目 ${entries.length} 个，分类 ${categories.length} 个`);
  console.log('类型统计：', JSON.stringify(counts));
  const missing = entries.filter((e) => e.kind === 'missing');
  if (missing.length) {
    console.log('README 中未找到对应文件的链接：');
    missing.forEach((e) => console.log(`  - ${e.title} -> ${e.path}`));
  }
}

main();
