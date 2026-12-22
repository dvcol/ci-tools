import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';

const CONFIG = join(import.meta.dirname, '../.releaserc.json');

// A file-only Git remote exercises tag discovery and push checks without using the runner's credentials.
it.each([
  { base: '', message: 'feat!: first API', expected: '1.0.0' },
  { base: '1.7.0', message: 'fix: preserve identifiers', expected: '1.7.1' },
  { base: '1.7.0', message: 'feat: add history', expected: '1.8.0' },
  { base: '1.7.0', message: 'feat(api)!: replace the old client', expected: '2.0.0' },
  { base: '1.7.0', message: 'docs: explain releases', expected: '' },
])('previews $message after "$base"', ({ base, message, expected }) => {
  expect.assertions(2);
  using directory = mkdtempDisposableSync(join(tmpdir(), 'semver-'));
  const cwd = directory.path;
  const env = { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();

  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('remote', 'add', 'origin', pathToFileURL(join(cwd, '.git')).href);
  copyFileSync(CONFIG, join(cwd, '.releaserc.json'));
  // An existing 2.0.0 manifest must not turn a breaking change after v1.7.0 into 3.0.0.
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ name: 'fixture', version: '2.0.0' }));
  git('add', '.');
  git('commit', '-qm', 'chore: initialize fixture');
  if (base) git('tag', 'v' + base);
  git('commit', '--allow-empty', '-qm', message);

  const preview = execFileSync('semantic-release', ['--dry-run', '--no-ci'], {
    cwd,
    env,
    encoding: 'utf8',
    stdio: 'pipe',
  });
  const result = expected ? `Release note for version ${expected}:` : 'There are no relevant changes';
  expect(preview).toContain(result);
  expect(git('tag')).toBe(base ? 'v' + base : '');
});
