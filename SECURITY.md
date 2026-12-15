# Security policy

## Supported versions

This repository is private and deployed only by its author. There are no
long-term-support branches; `main` is the only maintained line.

## Reporting a vulnerability

Please **do not** open a public issue or pull request for a security problem.

1. Use [GitHub private vulnerability reporting](https://github.com/mhmdfaroukdev/stadiora/security/advisories/new)
   on this repository, or
2. Contact the author directly through [github.com/mhmdfaroukdev](https://github.com/mhmdfaroukdev).

Include the affected commit or branch, reproduction steps, impact and any
suggested fix. You will get an acknowledgement as soon as the report is seen.

## Design decisions that matter here

- **No credentials in the client.** `MONGODB_URI` and `PORT` are read by the Node
  process at runtime with `--env-file-if-exists`. They are never inlined into
  `ui.js`, `viewer.js` or any HTML.
- **`.env` is git-ignored** (`.env.*` with an explicit `!.env.example` exception),
  and `.env.example` carries only inert values.
- **The preview server refuses path traversal.** `server/start.mjs` accepts only
  `[a-zA-Z0-9_./-]` paths, rejects `..`, and serves from `dist/` exclusively.
- **Localhost-only binding.** `server/listen.mjs` binds `127.0.0.1`, not `0.0.0.0`,
  and auto-increments the port rather than failing open.
- **Input validation before work.** `/api/events` rejects oversized, malformed and
  out-of-range parameters with `400` before any database call, caps results at 50,
  projects only `name` and `date`, and never leaks driver error text.
- **No `x-powered-by`.** Disabled in Express; the preview server does not send it.
- **Production builds ship without source maps** — asserted by `tests/build.test.mjs`.
- **Automated credential scanning.** `tests/hygiene.test.mjs` fails on known secret
  shapes across the whole tree, and the CI workflow re-scans `dist/`.

## Scope

In scope: credential leakage, path traversal, injection into `/api/events`,
client-side storage exposure, and anything that would let a visitor escape the
`dist/` sandbox.

Out of scope: denial of service against the local preview server, and the accuracy
of the stadium model (it is explicitly an estimate).

## Known non-issues

- Seats, comparisons and filters live in `localStorage` / `sessionStorage` on the
  visitor's own device. Nothing is transmitted.
- `/cairo/` is `noindex, nofollow`.
- The site issues no cookies and runs no third-party scripts.
