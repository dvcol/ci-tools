import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const STABLE_VERSION = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;

function readManifest(source: string) {
  const manifest: unknown = JSON.parse(source);
  assert(manifest && typeof manifest === 'object', 'Missing package manifest');
  assert('name' in manifest && typeof manifest.name === 'string', 'Missing package name');
  assert('version' in manifest && typeof manifest.version === 'string', 'Missing package version');
  return { name: manifest.name, version: manifest.version };
}

const { ARCHIVE, GITHUB_REF } = process.env;
assert(ARCHIVE, 'Missing package archive');
const packed = execFileSync('tar', ['-xOzf', ARCHIVE, 'package/package.json'], { encoding: 'utf8' });
const manifest = readManifest(packed);
assert.deepEqual(manifest, readManifest(readFileSync('package.json', 'utf8')), 'Wrong package or version');
assert.match(manifest.version, STABLE_VERSION, 'Expected a stable release version');
assert.equal(GITHUB_REF, `refs/tags/v${manifest.version}`, 'Tag does not match the packed version');
