import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const VERIFY = join(import.meta.dirname, '../actions/verify-package/verify.ts');
const PACKAGE = { name: '@example/client', version: '1.0.0' };

// The action must inspect the archive itself, including when a stale tarball is uploaded.
function verify(ref: string, packed = PACKAGE, checkout = PACKAGE) {
  using directory = mkdtempDisposableSync(join(tmpdir(), 'verify-package-'));
  const cwd = directory.path;
  mkdirSync(join(cwd, 'package'));
  writeFileSync(join(cwd, 'package/package.json'), JSON.stringify(packed));
  writeFileSync(join(cwd, 'package.json'), JSON.stringify(checkout));
  execFileSync('tar', ['-czf', 'client.tgz', 'package/package.json'], { cwd });
  execFileSync(process.execPath, [VERIFY], {
    cwd,
    env: { PATH: process.env.PATH, GITHUB_REF: ref, ARCHIVE: 'client.tgz' },
    stdio: 'pipe',
  });
}

it('accepts a matching stable release', () => {
  expect.assertions(1);
  expect(() => verify('refs/tags/v1.0.0')).not.toThrow();
});

it.each(['refs/heads/v1.0.0', 'refs/tags/v1', 'refs/tags/v1.0.1'])('rejects %s', ref => {
  expect.assertions(1);
  expect(() => verify(ref)).toThrow('Tag does not match');
});

it.each([{ ...PACKAGE, name: '@example/other' }, { ...PACKAGE, version: '1.0.1' }])(
  'rejects a stale archive containing $name@$version',
  packed => {
    expect.assertions(1);
    expect(() => verify('refs/tags/v1.0.0', packed)).toThrow('Wrong package or version');
  },
);

it('rejects prereleases even when the tag matches', () => {
  expect.assertions(1);
  const candidate = { ...PACKAGE, version: '1.0.0-rc.1' };
  expect(() => verify('refs/tags/v1.0.0-rc.1', candidate, candidate)).toThrow('Expected a stable release');
});
