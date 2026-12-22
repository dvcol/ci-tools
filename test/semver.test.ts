import { execFileSync } from 'node:child_process';
import { mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const VERSION = join(import.meta.dirname, '../version.ts');
const BIN = join(import.meta.dirname, '../node_modules/.bin');

// Real Git history and release commits are needed to exercise the release tools. No fixture has a remote.
function fixture(cwd: string, previous: string, message: string) {
  const output = join(cwd, 'outputs');
  const env = {
    PATH: process.env.PATH,
    HOME: cwd,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GITHUB_OUTPUT: output,
  };
  const run = (command: string, ...args: string[]) =>
    execFileSync(command, args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();

  run('git', 'init', '-q', '-b', 'main');
  run('git', 'config', 'user.name', 'Fixture');
  run('git', 'config', 'user.email', 'fixture@example.invalid');
  const manifest = { name: 'fixture', version: previous ? '2.0.0' : '1.0.0' };
  writeFileSync(join(cwd, 'package.json'), JSON.stringify(manifest));
  run('git', 'add', 'package.json');
  run('git', 'commit', '-qm', 'chore: initialize fixture');
  if (previous) {
    run('git', 'tag', previous);
    run('git', 'tag', 'v1');
    run('git', 'tag', 'v1.7');
    run('git', 'tag', 'v2.0.0-beta.1');
  }
  run('git', 'commit', '--allow-empty', '-qm', message);
  writeFileSync(output, '');
  const version = run(process.execPath, VERSION);
  return { run, version, outputs: readFileSync(output, 'utf8') };
}

it.each([
  { previous: '', message: 'feat!: first API', expected: '1.0.0' },
  { previous: 'v1.7.0', message: 'fix: preserve identifiers', expected: '1.7.1' },
  { previous: 'v1.7.0', message: 'perf: reduce requests', expected: '1.7.1' },
  { previous: 'v1.7.0', message: 'feat: add history', expected: '1.8.0' },
  { previous: 'v1.7.0', message: 'feat(api)!: replace the old client', expected: '2.0.0' },
])('releases $expected for $message', ({ previous, message, expected }) => {
  expect.assertions(4);
  using directory = mkdtempDisposableSync(join(tmpdir(), 'semver-'));
  const { run, version, outputs } = fixture(directory.path, previous, message);
  const [major, minor] = expected.split('.');
  expect(outputs).toBe(`version=${expected}\ntag=v${expected}\nmajor=v${major}\nminor=v${major}.${minor}\n`);

  run(join(BIN, 'commit-and-tag-version'), '--preset', 'conventionalcommits', '--release-as', version);
  expect(run('git', 'describe', '--exact-match', 'HEAD')).toBe('v' + expected);
  expect(JSON.parse(readFileSync(join(directory.path, 'package.json'), 'utf8'))).toMatchObject({ version: expected });
  expect(run(join(BIN, 'extract-changelog-release'))).toContain(message.split(': ')[1]);
});

it.each(['', 'v1.7.0'])('skips docs-only changes after "%s"', previous => {
  expect.assertions(2);
  using directory = mkdtempDisposableSync(join(tmpdir(), 'semver-'));
  const { version, outputs } = fixture(directory.path, previous, 'docs: explain releases');
  expect(version).toBe('');
  expect(outputs).toBe('');
});
