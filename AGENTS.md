# Working on ci-tools

- Keep shared automation generic. The calling repository owns its release trigger, environment restrictions and npm identity. Keep secrets out of composite inputs.
- Write repository scripts and test logic in TypeScript. Run them directly with the pinned Node version. Use package scripts, hook launchers and workflow steps to invoke tools. Keep branching, parsing, file manipulation and validation out of shell commands.
- Use version tags for public actions. Use the review branch only for integration tests before the first release.
- Use the pinned Node and pnpm versions. Install with `pnpm install --frozen-lockfile`. Run `pnpm run lint:actions`, `pnpm run lint:type` and `pnpm test`. Test changes with a caller before promoting a new version. Only create test tags in disposable local repositories. Never dispatch a release to test a change.

## Choosing between conflicting rules

- Reproduce the conflict with a small example and check the effective configuration. Prefer the idiom that protects correctness, makes control flow clear and fits the target runtime. For example, prefer `async`/`await` over `.then()` chains and keep checks for floating and misused promises.
- Explain every disabled rule, disabled fix, exception and override in a comment beside the setting. Name the concrete problem, the preferred practice and why the scope is appropriate. A reference to a preset or a passing build alone is insufficient.
- Keep the strictest compatible checks. Limit exceptions to the affected files or runtime. Verify a valid example and a failing one so the surrounding protections remain effective.
