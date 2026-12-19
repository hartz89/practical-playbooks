import { mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';
import { buildSampleRepo } from '../src/sampleRepo';
import { createSnapshot, applySetup } from '../src/snapshot';
import { git } from '../src/git';

describe('trial snapshots', () => {
  const work = mkdtempSync(join(tmpdir(), 'snap-'));
  const repo = join(work, 'repo');
  const commits = buildSampleRepo(repo);

  it('contain the code as of the parent commit and nothing from later', () => {
    const target = commits[2]; // the clamp fix
    const dir = join(work, 'trial');
    createSnapshot(repo, `${target}^`, dir);

    // Exactly one commit of history, no branches or remotes to explore.
    expect(git(dir, ['rev-list', '--all', '--count'])).toBe('1');
    expect(git(dir, ['remote'])).toBe('');
    expect(() => git(dir, ['cat-file', '-e', target])).toThrow();

    // The bug is still there and the fix's test doesn't exist yet.
    expect(readFileSync(join(dir, 'src/clamp.js'), 'utf8')).toContain('Math.max(max');
    expect(existsSync(join(dir, 'test/clamp.test.js'))).toBe(false);
  });

  it('applies setups by removing or replacing harness files', () => {
    const a = join(work, 'a');
    createSnapshot(repo, 'HEAD', a);
    applySetup(a, { remove: ['CLAUDE.md'] });
    expect(existsSync(join(a, 'CLAUDE.md'))).toBe(false);

    const b = join(work, 'b');
    const rewrite = join(work, 'rewrite.md');
    writeFileSync(rewrite, '# Rewritten\n');
    createSnapshot(repo, 'HEAD', b);
    applySetup(b, { replace: { 'CLAUDE.md': rewrite } });
    expect(readFileSync(join(b, 'CLAUDE.md'), 'utf8')).toBe('# Rewritten\n');
    execSync('git status --porcelain', { cwd: b }); // still a working git repo
  });
});
