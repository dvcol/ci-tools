import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { Bumper } from 'conventional-recommended-bump';
import { inc, maxSatisfying, SemVer } from 'semver';

// Floating aliases and prereleases must not move the stable release baseline.
const tags = execFileSync('git', ['tag', '--merged', 'HEAD', '--list', 'v*'], { encoding: 'utf8' });
const previous = maxSatisfying(tags.trim().split('\n'), '*');
const change = await new Bumper().loadPreset('conventionalcommits').tag(previous ?? '').bump();

if ('releaseType' in change) {
  const version = previous ? inc(previous, change.releaseType) : '1.0.0';
  assert.ok(version, 'Expected a semantic version');
  const { major, minor } = new SemVer(version);
  const output = `version=${version}\ntag=v${version}\nmajor=v${major}\nminor=v${major}.${minor}\n`;
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output);
  process.stdout.write(`${version}\n`);
}
