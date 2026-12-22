# ci-tools

Shared GitHub workflows and actions for Node and pnpm projects. The setup action reads `.node-version` and `packageManager` from the checkout. The caller owns its code, environments and npm identity.

| Entry point | Purpose |
| --- | --- |
| `actions/setup` | Install pinned tools and frozen dependencies. Optionally build a specific lint preset revision. |
| `version.ts` | Preview the release and alias tags from Git history without changing the checkout. |
| `actions/verify-package` | Compare the tested npm archive with the manifest and exact stable tag. |
| `.github/workflows/package.yml` | Check the pull request title and run the caller's Turbo lint, unit and packed consumer tasks. |
| `.github/workflows/release.yml` | Calculate the version for a manual release from main, check the candidate and create the GitHub tag and release. |

## Choose a version

| Reference | Updates |
| --- | --- |
| `@v1.2.3` | Fixed release. Use this for reproducible checks and publishing. |
| `@v1.2` | Patches in the 1.2 line. |
| `@v1` | Patches and features in the 1.x line. |

Each workflow checks out its own setup action at the same commit using [GitHub.com's job context](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#job-context). Reserve `.ci-tools/` for that checkout on runners.

After checks pass on a push to `main`, the same Conventional Commits preset used for package releases analyzes changes since the highest reachable stable `vX.Y.Z` tag. The first release is `v1.0.0`. After that, `fix:` and `perf:` bump the patch, `feat:` bumps the minor, and `!` or a `BREAKING CHANGE:` footer bumps the major. A docs-only or chore-only change leaves the tags alone. Use a release-bearing squash title for changes that callers should receive.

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

## Preview a release

Use the Node version from `.node-version` and pnpm from `package.json`. In ci-tools, run `pnpm install --frozen-lockfile`, `pnpm run lint:actions`, `pnpm run lint:type` and `pnpm test`. This private package is never published. Its tests use the same locked tools as the release job.

From the package checkout with full history and ci-tools in a sibling folder, run `node ../ci-tools/version.ts`. If it prints no version, there is nothing to release. To preview the changelog, substitute the printed version for `X.Y.Z` in the following command.

```sh
../ci-tools/node_modules/.bin/commit-and-tag-version --preset conventionalcommits --release-as X.Y.Z --dry-run
```

## Release a package

Use a manual workflow on `main` and grant `contents: write` only to its release job. The shared workflow installs the release tools from its own frozen lockfile. It uses the same version calculation as the ci-tools tags, then passes that exact version to `commit-and-tag-version`. This keeps `1.0.0` for an initial release and avoids double bumps when a manifest is ahead of its tag. The caller only needs the package checks described above.

```yaml
on: workflow_dispatch
jobs:
  release:
    permissions:
      contents: write
    uses: dvcol/ci-tools/.github/workflows/release.yml@v2.0.0
```

Version 2 removes the `version` input. Use `lint-config-ref` for the unpublished preset or `local-setup: true` to install through the caller's `.github/actions/setup` action. A successful GitHub release returns its annotated `tag`. An empty result means the caller must skip npm dispatch.

Keep npm publication in the caller's `publish.yml` workflow. Before uploading the tested archive, run `dvcol/ci-tools/actions/verify-package@v2.0.0` with its path as the `archive` input. Grant `id-token: write` only to the separate publishing job. Bind the npm trusted publisher to that repository, workflow and `npm` environment.

Public and private callers can use the same workflows. Restrict the `github` environment to `main` and `npm` to version tags. Manual dispatch is sufficient for a sole maintainer. Revisit required reviewers when opening contributions.
