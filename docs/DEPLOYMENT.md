# Deployment

STADIORA is split into a **static frontend** and an **optional Node backend**. They
are deployed separately and never share secrets.

```mermaid
flowchart LR
    subgraph repo["Repository"]
        SRC["client/ + server/ + tools/"]
    end

    SRC -->|"npm run build"| DIST["dist/"]
    DIST --> CP["Cloudflare Pages<br/>build: npm run build<br/>output: dist"]
    DIST --> V["Vercel / Netlify<br/>same dist output"]
    DIST --> NODE["Any Node host<br/>server/api.mjs"]

    NODE -->|"MONGODB_URI (server-side only)"| DB[("MongoDB Atlas")]
    CP -.->|"no database, no secrets"| API["/api/events → handled by the UI<br/>as “catalogue offline”"]
```

---

## 1. Frontend — Cloudflare Pages

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(repository root)* |
| Node version | `22` or `24` |

Everything needed by the browser is inside `dist/`:

```
dist/
├── index.html, ui.js, ui.css, back.css, favicon.svg
├── field.webp, gate.webp, goal.webp, lights.webp, night.webp
├── credits.html, tours.html
└── cairo/
    ├── index.html, descent.js, orbit.mp4, orbit.webp, pavilion.glb
    ├── viewer.js + hashed chunks (three.js, architecture, live)
    ├── css/, fonts/, lighting/
```

**Before the first publish:**

```bash
npm ci
npm run clean      # dist/ is not cleaned automatically
npm run build
npm test           # build.test.mjs verifies every HTML asset reference resolves
```

`vercel.json` and `netlify.toml` already point at the same `dist` output, so the
same build works on those platforms without changes.

### What is *not* deployed

- `.env` and any `MONGODB_URI`
- `server/`, `scripts/`, `tools/`, `tests/`
- `runtime/node.exe`
- `node_modules/`

`tests/hygiene.test.mjs` fails the build if a credential-shaped string exists
anywhere in the tree, and the CI workflow re-scans `dist/` before uploading it.

### Preview

The current static preview is served at
**<https://stadiumx.stadiora.workers.dev/>**.

---

## 2. Backend — optional

The catalogue is genuinely optional. Without it the site is fully usable: seat
exploration, saving, comparison, tours and export all work, and the search dialog
shows an explicit "database not connected" state.

### Run it

```bash
npm ci
npm run build
MONGODB_URI="mongodb+srv://…" npm run server      # macOS/Linux
$env:MONGODB_URI="mongodb+srv://…"; npm run server  # PowerShell
```

Or copy `.env.example` to `.env` and run `npm run server` — Node loads it with
`--env-file-if-exists`.

### Requirements

- Binds to `127.0.0.1` by default; put a reverse proxy in front of it for public
  access.
- `MONGODB_URI` must be supplied **only** to the server process. It is never read
  by client code and never appears in `dist/`.
- The expected collection is `events`, with documents shaped like
  `{ _id, name, date, venue, published, available, area, tier }`.

### Health check

```bash
curl -i http://127.0.0.1:3000/api/events
```

- `200` with a JSON array — database reachable
- `503 {"error":"catalog_offline"}` — no database, or the query failed
- `400` — malformed query parameters

---

## 3. Post-deploy verification

Run this against the published URL:

- [ ] `/` loads and the intro plays, then dismisses
- [ ] Navigation, `/` search and the day/night toggle work
- [ ] `/cairo/` renders the overview map and sectors are selectable
- [ ] A seat opens the first-person view and the panel updates
- [ ] `#night` and the light toggle switch lighting
- [ ] `?live=1` plays the descent and loads the LIVE pack
- [ ] `?view=drone` and `?view=pitch` open the tours
- [ ] Mobile width shows the hamburger layout
- [ ] Browser console is free of errors
- [ ] `dist/` contains no `.env` values, tokens or connection strings
- [ ] `robots.txt` / `noindex` on `/cairo/` behave as before

---

## 4. Rollback

Static hosts keep previous deployments: roll back to the last known-good build in
the provider dashboard, then re-run the checklist above. Because `dist/` is fully
reproducible from a commit (`npm ci && npm run clean && npm run build`), any tag
can be rebuilt byte-for-byte apart from hashed chunk names.
