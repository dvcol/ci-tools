# ci-tools

Shared GitHub workflows and actions for Node and pnpm projects. The setup action reads `.node-version` and `packageManager` from the checkout. The caller owns its code, environments and npm identity.

| Entry point | Purpose |
| --- | --- |
| `actions/setup` | Install pinned tools and frozen dependencies. Optionally build a specific lint preset revision. |
| `.github/workflows/package.yml` | Check the pull request title and run the caller's Turbo lint, unit and packed consumer tasks. |
| `.github/workflows/release.yml` | Run an approved manual release from main, check the candidate and create the GitHub tag and release. |

## Choose a version

| Reference | Updates |
| --- | --- |
| `@v1.2.3` | Fixed release. Use this for reproducible checks and publishing. |
| `@v1.2` | Patches in the 1.2 line. |
| `@v1` | Patches and features in the 1.x line. |

Each workflow checks out its own setup action at the same commit using [GitHub.com's job context](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#job-context). Reserve `.ci-tools/` for that checkout on runners.

After checks pass on a push to `main`, semantic-release analyzes conventional commits since the last exact version. The first release is `v1.0.0`. After that, `fix:` and `perf:` bump the patch, `feat:` bumps the minor, and `!` or a `BREAKING CHANGE:` footer bumps the major. A docs-only or chore-only change leaves the tags alone. Use a release-bearing squash title for changes that callers should receive.

Git pushes all three tags together. Only the major and minor aliases can move. A new minor leaves the previous minor alias intact. A new major leaves the previous major intact. The workflow creates no npm package or release commit. For server-side protection, restrict updates and deletion of full version tags with a repository ruleset that excludes the floating aliases.

## Check a package

```yaml
permissions:
  contents: read
jobs:
  package:
    uses: dvcol/ci-tools/.github/workflows/package.yml@v1.0.0
```

The caller supplies Turbo tasks `ci:lint`, `ci:test`, `lint:commitlint` and `test:package`. Pass `lint-config-ref` only when the caller uses a local link to the unpublished preset.

## Release a package

Use a manual workflow with a choice input of `first`, `patch`, `minor` or `major`. Pass it as `version` and grant `contents: write` only to the release job. Protect the caller's `github` environment. Start with a manifest at `1.0.0` and choose `first` once. The caller supplies `release` using commit-and-tag-version and `release:changelog` using extract-changelog-release. The workflow returns the annotated tag for an optional separate npm workflow in the calling repository.

Public and private repositories can use the same workflows. The shared jobs use the caller's token and require no personal access token. Keep publishing credentials and npm approval in the calling repository.
