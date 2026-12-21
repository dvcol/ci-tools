# ci-tools

Shared GitHub workflows and actions for Node and pnpm projects. The setup action reads `.node-version` and `packageManager` from the checkout. The caller owns its code, environments and npm identity.

| Entry point | Purpose |
| --- | --- |
| `actions/setup` | Install pinned tools and frozen dependencies. Optionally build a specific lint preset revision. |
| `.github/workflows/package.yml` | Check the pull request title and run the caller's Turbo lint, unit and packed consumer tasks. |
| `.github/workflows/release.yml` | Run an approved manual release from main, check the candidate and create the GitHub tag and release. |

## Check a package

```yaml
permissions:
  contents: read
jobs:
  package:
    uses: dvcol/ci-tools/.github/workflows/package.yml@dvcol/shared-ci
```

The example targets the draft. Switch to a reviewed version tag when available. The caller supplies Turbo tasks `ci:lint`, `ci:test`, `lint:commitlint` and `test:package`. Pass `lint-config-ref` only when the caller uses a local link to the unpublished preset.

## Release a package

Use a manual workflow with a choice input of `first`, `patch`, `minor` or `major`. Pass it as `version` and grant `contents: write` only to the release job. Protect the caller's `github` environment. Start with a manifest at `1.0.0` and choose `first` once. The caller supplies `release` using commit-and-tag-version and `release:changelog` using extract-changelog-release. The workflow returns the annotated tag for an optional separate npm workflow in the calling repository.

Public and private repositories can use the same workflows. The shared jobs use the caller's token and require no personal access token. Keep publishing credentials and npm approval in the calling repository.
