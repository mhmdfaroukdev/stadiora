# Contributing to STADIORA

Thanks for helping. This is a **private, proprietary** repository — contributing
does not grant any licence to the source, and there is no open-source licence by
design.

## Ground rules

1. **Preserve what works.** Stadium geometry, seat positioning, camera
   transitions, the LIVE experience, the Earth-to-Cairo intro, day/night lighting
   and the existing performance tuning are all load-bearing. Do not redesign them
   without an agreed issue first.
2. **Do not invent features, statistics or benchmarks.** Documentation must
   describe what the code actually does.
3. **No secrets.** Never commit `.env`, connection strings, tokens or
   `runtime/node.exe`.
4. **No root `LICENSE`.** Adding one requires explicit approval from the author.
5. **Keep third-party notices.** If you add a dependency, add its licence text to
   `docs/licenses/<name>/` and list it in `NOTICE.md`.
6. **Commit style:** [Conventional Commits](https://www.conventionalcommits.org/).

## Getting set up

```bash
git clone https://github.com/mhmdfaroukdev/stadiora.git
cd stadiora
npm ci
npm run build
npm start
```

See [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) for the full workflow.

## Making a change

1. Branch from `main`: `git checkout -b feat/short-description`
2. Keep diffs small and focused; avoid reformatting untouched code.
3. Add or extend a test in `tests/` for anything behavioural.
4. Update documentation if behaviour changed.
5. Run the gate:

   ```powershell
   npm.cmd run check
   ```

6. Capture new screenshots with `npm run shots` if the change is visual.

## Pull requests

Use the PR template. A PR is ready for review when:

- `npm run lint` reports no errors
- `npm run build` succeeds
- `npm test` passes
- Visual changes include a real screenshot
- No credentials or licensed assets without attribution are included

## Reporting bugs

Use the **Bug report** issue template. For anything involving the 3D view, include
your browser, GPU/renderer and whether `?live`, `#night` or a seat deep link was
involved — the *lite* tier behaves differently on software renderers.

## Security issues

Please do **not** open a public issue. Follow [`SECURITY.md`](SECURITY.md).
