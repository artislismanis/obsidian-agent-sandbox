---
name: verify
description: Run the real checks before you commit or call a change done. Use after a change to `container/`, `plugin/src/` or `workspace/`. The unit tests alone do not try a container or Obsidian.
---

# Verify a change for real

`npm run test` starts no container and no Obsidian. A change can pass it and still be broken. Run the row below for the path you changed. Details are in `docs/testing.md`.

Run every command from `plugin/` unless it says otherwise. Start with `npm ci`, then `npm run check`.

| Changed path | Run |
| --- | --- |
| `container/` | `cd ../container && docker compose build`, then `npm run test:integration`, then `docker compose exec sandbox verify.sh` |
| `plugin/src/` | `npm run build`, then `npm run test:e2e:headless` and `npm run test:e2e:bridge:headless` |
| `workspace/` | `npm run test:integration -- hooks statusline` |

Tests use the vault in `plugin/test/e2e/vaults/simple` and `container/example-vault`. Never point them at a real vault or a real login.

## One check must fail

Run `npm run test:integration -- firewall -t "8.2"`. The test named `8.2 allows an allowlisted domain and blocks a non-allowlisted one` passes only when the blocked host is refused. A pass there means the block worked.

## A skip is not a pass

Exit code 0 can hide skipped tests. If the output says `[integration] Docker unavailable, tests will skip`, nothing ran. Look for `↓` lines in the verbose output too. Report each skip and its cause. Never report a skipped suite as passed.

## Known causes of failure

- `oas-sandbox:latest` is missing. Build the image first.
- Ports `17681` and `38080` are taken.
- The e2e run needs `libnss3`, `libnspr4` and `libasound2t64`, and a first run downloads Obsidian. With no network it fails. If the browser session will not start, the command sandbox may be on. See `docs/testing.md`.

## What this cannot prove

The look of the UI and a live model reply need a person. Use `docs/qa-test-plan.md`.
