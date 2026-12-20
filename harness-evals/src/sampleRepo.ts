import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execSync } from 'node:child_process';
import { commitEnv } from './git';

/**
 * Builds a small sample repository for the demo: a utility library with eight
 * real bugs, each fixed in its own commit together with a test, the way a
 * team's PR history looks. Plain JavaScript and node:test, so trials need no
 * package install.
 */
const BUGGY: Record<string, string> = {
  'src/sum.js': 'export function sum(xs) {\n  let total = 0;\n  for (let i = 1; i < xs.length; i++) total += xs[i];\n  return total;\n}\n',
  'src/capitalize.js': 'export function capitalize(s) {\n  return s[0].toUpperCase() + s.slice(1);\n}\n',
  'src/clamp.js': 'export function clamp(x, min, max) {\n  return Math.max(max, Math.min(min, x));\n}\n',
  'src/leapYear.js': 'export function isLeapYear(y) {\n  return y % 4 === 0;\n}\n',
  'src/slugify.js': "export function slugify(s) {\n  return s.trim().replace(/\\s+/g, '-');\n}\n",
  'src/average.js': "import { sum } from './sum.js';\n\nexport function average(xs) {\n  return sum(xs) / xs.length;\n}\n",
  'src/chunk.js': 'export function chunk(xs, size) {\n  const out = [];\n  for (let i = 0; i + size <= xs.length; i += size) out.push(xs.slice(i, i + size));\n  return out;\n}\n',
  'src/percent.js': 'export function formatPercent(x) {\n  return Math.floor(x * 100) + \'%\';\n}\n',
};

const FIXES: { file: string; fixed: string; test: string; message: string }[] = [
  { file: 'src/sum.js', fixed: BUGGY['src/sum.js'].replace('let i = 1', 'let i = 0'), message: 'sum() skips the first element\n\nsum([1, 2, 3]) returns 5 instead of 6.',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { sum } from '../src/sum.js';\n\ntest('sums every element', () => assert.equal(sum([1, 2, 3]), 6));\n" },
  { file: 'src/capitalize.js', fixed: "export function capitalize(s) {\n  if (!s) return '';\n  return s[0].toUpperCase() + s.slice(1);\n}\n", message: 'capitalize() throws on an empty string\n\nIt should return an empty string instead.',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { capitalize } from '../src/capitalize.js';\n\ntest('handles empty strings', () => assert.equal(capitalize(''), ''));\ntest('capitalizes', () => assert.equal(capitalize('cat'), 'Cat'));\n" },
  { file: 'src/clamp.js', fixed: 'export function clamp(x, min, max) {\n  return Math.min(max, Math.max(min, x));\n}\n', message: 'clamp() returns the wrong bound\n\nclamp(5, 0, 10) should be 5.',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { clamp } from '../src/clamp.js';\n\ntest('keeps values in range', () => assert.equal(clamp(5, 0, 10), 5));\ntest('clamps high', () => assert.equal(clamp(15, 0, 10), 10));\n" },
  { file: 'src/leapYear.js', fixed: 'export function isLeapYear(y) {\n  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;\n}\n', message: 'isLeapYear() is wrong for century years\n\n1900 was not a leap year; 2000 was.',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { isLeapYear } from '../src/leapYear.js';\n\ntest('century rule', () => { assert.equal(isLeapYear(1900), false); assert.equal(isLeapYear(2000), true); });\n" },
  { file: 'src/slugify.js', fixed: "export function slugify(s) {\n  return s.trim().toLowerCase().replace(/\\s+/g, '-');\n}\n", message: 'slugify() keeps uppercase letters\n\nSlugs should be lowercase.',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { slugify } from '../src/slugify.js';\n\ntest('lowercases', () => assert.equal(slugify('Hello World'), 'hello-world'));\n" },
  { file: 'src/average.js', fixed: "import { sum } from './sum.js';\n\nexport function average(xs) {\n  if (xs.length === 0) return 0;\n  return sum(xs) / xs.length;\n}\n", message: 'average() of an empty list is NaN\n\nReturn 0 instead.',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { average } from '../src/average.js';\n\ntest('empty list', () => assert.equal(average([]), 0));\n" },
  { file: 'src/chunk.js', fixed: 'export function chunk(xs, size) {\n  const out = [];\n  for (let i = 0; i < xs.length; i += size) out.push(xs.slice(i, i + size));\n  return out;\n}\n', message: 'chunk() drops the last partial chunk\n\nchunk([1, 2, 3], 2) should give [[1, 2], [3]].',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { chunk } from '../src/chunk.js';\n\ntest('keeps the remainder', () => assert.deepEqual(chunk([1, 2, 3], 2), [[1, 2], [3]]));\n" },
  { file: 'src/percent.js', fixed: "export function formatPercent(x) {\n  return Math.round(x * 100) + '%';\n}\n", message: 'formatPercent() truncates instead of rounding\n\n0.129 should format as 13%.',
    test: "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { formatPercent } from '../src/percent.js';\n\ntest('rounds', () => assert.equal(formatPercent(0.129), '13%'));\n" },
];

export function buildSampleRepo(dir: string): string[] {
  const write = (file: string, content: string) => {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), content);
  };
  const sh = (cmd: string) => execSync(cmd, { cwd: dir, stdio: 'pipe', env: { ...process.env, ...commitEnv } }).toString().trim();
  mkdirSync(dir, { recursive: true });
  sh('git init -q -b main');
  write('package.json', JSON.stringify({ name: 'sample-utils', type: 'module', scripts: { test: 'node --test' } }, null, 2) + '\n');
  write('CLAUDE.md', '# sample-utils\n\n- Plain ES modules, no dependencies.\n- Every bug fix adds a test in test/<name>.test.js using node:test.\n- Run the tests with `npm test`.\n');
  write('test/.gitkeep', '');
  for (const [f, c] of Object.entries(BUGGY)) write(f, c);
  sh('git add -A && git commit -q -m "Initial utilities"');
  const shas: string[] = [];
  for (const fix of FIXES) {
    write(fix.file, fix.fixed);
    write(`test/${fix.file.replace('src/', '').replace('.js', '')}.test.js`, fix.test);
    sh('git add -A');
    execSync('git commit -q -F -', { cwd: dir, input: fix.message, env: { ...process.env, ...commitEnv } });
    shas.push(sh('git rev-parse HEAD'));
  }
  return shas;
}
