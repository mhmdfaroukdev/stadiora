# Development guide

## Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | 22 or newer | 24 LTS recommended; `runtime/node.exe` is 22.16.0 |
| npm | 10+ | Ships with Node |
| Chrome or Edge | recent | Only needed for `npm run shots` |
| Python | 3.x | Only needed to regenerate offline assets |
| Blender | 4.3.2 | Only needed to rebuild `pavilion.glb` |

## First run

```bash
npm ci
npm run build
npm start
```

`npm start` serves `dist/` on `http://127.0.0.1:3000` and opens a browser. The
port auto-increments when 3000 is busy, and the server binds to `127.0.0.1` only.

### Windows PowerShell note

If PowerShell refuses to load `npm.ps1` because of the execution policy, call
`npm.cmd` instead:

```powershell
npm.cmd install
npm.cmd run dev
```

`START.cmd` is a zero-install shortcut: it runs the bundled `runtime/node.exe`
against `server/start.mjs`.

## Daily loop

```powershell
npm.cmd run dev
```

`dev` = `build`, then `server/api.mjs --open --watch-client`. The watcher uses
`fs.watch` on `client/` with a 250 ms debounce and re-runs `npm run build`
serially, queuing at most one pending run. Refresh the browser when it prints
`Refresh your browser`. Restart the server after editing anything in `server/`.

## Checks you should run before pushing

```powershell
npm.cmd run check      # lint → build → test
```

| Command | Expectation |
| --- | --- |
| `npm run lint` | 0 errors. ~10 `no-unused-vars` warnings are known and tolerated (see below). |
| `npm run build` | Produces `dist/ui.js`, `dist/ui.css`, `dist/cairo/viewer.js` and hashed chunks. |
| `npm test` | All suites pass (`node --test "tests/**/*.test.mjs"`). |

### About the lint warnings

`eslint.config.mjs` uses espree with JSX enabled, so no React plugin is needed.
The rule set is intentionally limited to correctness checks.

`no-unused-vars` is a **warning** in plain `.js` files because the existing source
contains genuinely vestigial locals (for example `occ`, `seatTotal`, `eur` in
`cairo.js`) that are left alone deliberately — removing them is a code change with
no functional benefit. It is switched **off** for `.jsx`, because ESLint's core
scope analysis does not treat JSX element references as variable usage and would
otherwise flag every imported icon.

## Regenerating screenshots

```powershell
npm.cmd run build
npm.cmd run shots                 # every scenario
npm.cmd run shots 06 07           # a subset, matched by name
```

`tools/screenshot.mjs` drives a headless Chrome instance over the Chrome DevTools
Protocol (no npm dependency — Node ships `fetch` and `WebSocket`). It:

1. starts a preview server if none is already listening on the target URL,
2. opens a fresh tab per scenario,
3. waits for a real DOM condition (`#loading.is-done` for the 3D app, `.present`
   for the landing page) instead of a fixed sleep,
4. applies an optional in-page script, waits for camera tweens to settle,
5. captures the viewport at 1600 × 1000 (430 × 932 for the mobile scenario).

Override with `STADIORA_URL` and `CHROME_PATH` environment variables.

## Offline asset pipeline

Everything under `tools/assets/` is offline and reproducible:

| File | Purpose |
| --- | --- |
| `get4` | Raw OpenStreetMap XML extract (ODbL) |
| `dims.py` | → `outline.json`, the 62-vertex stadium footprint |
| `landscape.py` | → `grounds.json`, 233 local features (paths, roads, stairs, buildings, green areas) |
| `orbit.py` | Renders the Earth → Cairo descent frames from `globe.jpg` (source of `cairo/orbit.mp4`) |
| `pavilion.py` + `pavilion.blend` | Blender 4.3.2 script that exports `cairo/pavilion.glb` |
| `MODEL.md` | Provenance register: checksums, ODbL attribution, regeneration commands |

Regenerate the geodata from `tools/assets/`:

```bash
python dims.py
python landscape.py
```

Rebuild the roof:

```bash
blender -b -t 2 --python pavilion.py
```

## Code conventions

- **ESM everywhere** on the Node side (`.mjs`), JSX on the client.
- Two-space indentation, UTF-8, LF endings — see `.editorconfig`.
- No framework-level state library; `useState`/`useRef` plus `localStorage` is enough.
- Anything visual must respect `prefers-reduced-motion`.
- Do not add a root `LICENSE` file — this is a private, proprietary repository.
- Never commit `.env`, `runtime/node.exe` or `dist/`.

## Commit style

[Conventional Commits](https://www.conventionalcommits.org/):

```
feat(seat): clamp block orbit to the sector bounds
fix(live): guard the floodlight pack against a missing light toggle
docs(readme): capture real screenshots with tools/screenshot.mjs
chore(ci): verify dist contains no credential-like strings
```
