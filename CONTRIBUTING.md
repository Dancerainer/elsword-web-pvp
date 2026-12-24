# Contributing to web pvp

## Verify a change

Use Node.js 24, pnpm and tar. Run these checks from the repository root.
The same checks run on Linux and Windows without a desktop client or runtime download.

```sh
pnpm install --frozen-lockfile
pnpm run test:source
pnpm build
git diff --exit-code -- contracts/lobby-config-v45.json
pnpm run test:network
pnpm run test:maintenance
```

The maintenance suite covers offline practice, profession switching, resource checks,
preferences, returning to the lobby, worker isolation and startup with both sets of
[server settings](docs/PUBLIC_ONLINE.md#environment-settings). The build regenerates
the lobby catalog. Review and commit an intentional catalog change with its input changes.
For releases with installed clients, follow the [paired update checks](docs/OPERATIONS.md#updating-a-server-with-installed-clients).

## Additional coverage

On Windows, run `pnpm run test:operations` to check the launchers and simulated SSH
commands. This suite keeps live services and private SSH settings out of the test.

With a prepared runtime, set `WEB_PVP_ASSET_ROOT` to the folder containing `native/` and
run `pnpm run test:maintenance:runtime` for the native pose checks. The full test
suite uses additional assets and evidence. Some extended network tests also require
archived client revisions. Report skipped checks and missing inputs explicitly.

## Submit a focused pull request

- Describe the behavior, affected clients, verification steps and rollback plan.
- Add a regression test and preserve existing compatibility and resource checks.
- Keep credentials, machine paths, deployment details and generated assets private.
- Follow the [evidence rules](docs/SOURCES.md) for behavior and data changes.
  Separate simulation results from observations made in the original client.
