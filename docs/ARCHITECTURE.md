# Architecture

STADIORA ships **two applications from one repository and one static output
directory**. Understanding that split explains most of the design decisions below.

```mermaid
flowchart TB
    subgraph static["dist/ (static, publishable)"]
        L["index.html<br/>React 19 landing page"]
        C["cairo/index.html<br/>Three.js viewer"]
        L --> LJS["ui.js  ·  ui.css"]
        C --> VJS["cairo/viewer.js"]
        VJS --> A["architecture-* (lazy)"]
        VJS --> LV["live-* (lazy)"]
        C --> D["descent.js (lazy, ?live only)"]
        A --> J1["tools/assets/grounds.json"]
        A --> J2["tools/assets/outline.json"]
        A --> G["pavilion.glb"]
    end

    subgraph node["Node (optional)"]
        S["server/start.mjs — preview, no deps"]
        E["server/api.mjs — Express"]
        R["server/routes/events.mjs"]
        DB[("MongoDB")]
    end

    L -->|"GET /api/events"| E
    E --> R
    R -.-> DB
```

---

## 1. Two entry points

### `/` — landing page (React)

`client/public/index.html` loads `ui.css`, `back.css` and `ui.js`.
`client/src/main.jsx` mounts `<App/>` with React 19's `createRoot`.

`client/src/App.jsx` owns:

- **Intro splash** — shown unless the referrer is `/cairo/` or the navigation is
  `back_forward`; auto-hides after 3300 ms (300 ms under reduced motion). The page
  wrapper carries the `inert` attribute while the intro is up.
- **The dialog page system** — one `<dialog data-page={page}>` renders
  `seat`, `profile`, `tour`, `exp`, `info`, `results` and `search`.
- **The history trail** — `go()` pushes onto a `trail` array; `backPage()` pops it.
  For `live`, `map`, `pitch` and `drone` the current page is written with
  `history.replaceState({page, trail})` *before* the full-page navigation, so the
  browser Back button can restore the dialog exactly.
- **Booking filters** — persisted in `sessionStorage.filters`; the calendar works
  in the `Africa/Cairo` time zone and refuses past dates.
- **The only network call on the site** — `fetch("/api/events?" + filters)`.

### `/cairo/` — 3D viewer (Three.js)

`client/public/cairo/index.html` holds the canvas and HUD, then:

```js
const live = new URLSearchParams(location.search).has('live')
if (live && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const flight = await import('./descent.js')
  await flight.approach          // resolves when the orbital video lands
}
await import('./viewer.js')      // esbuild bundle of client/src/stadium/cairo.js
```

`architecture.js` and `live.js` are themselves dynamic imports inside `cairo.js`,
so they become separate chunks that are only fetched when `?live` is present.

The two apps share no runtime state — only `localStorage` keys
(`day`, `lastSeat`, `cairo.saved`, `cairo.compare.v1`) and `sessionStorage.filters`.

---

## 2. Design system

### Landing page — `client/src/ui.css`

Night theme is the default; `.day` on `<main>` overrides it.

| Token | Night | Day |
| --- | --- | --- |
| `--ink` | `#fff4de` | `#17120e` |
| `--gold` | `#ffda91` | `#805011` |
| `--rim` | `#eeb365` | `#fff4dd` |
| `--pane` | `#20150dc9` | `#fffaf3b8` |
| `--bg` | `#100905` | `#f5ebe0` |
| `--shade` | `#0e0703` | `#fffaf2` |

Accent crimson: `linear-gradient(#991719, #490000)` with a `#ffc274` hairline.

Glassmorphism is built from a layered gradient over `var(--pane)` plus
`backdrop-filter: blur(14px)` (nav, filters and dialogs upgrade to `blur(26px)
saturate(160%)`) with an animated glint highlight. Focus rings are
`2px solid var(--gold)`.

Tailwind v4 is imported with `source(none)` and only a handful of utilities are
scanned — the layout is hand-written CSS, Tailwind just removes the boilerplate.

### 3D viewer — `client/public/cairo/css/style.css`

A separate token set (`--panel`, `--fg`, `--muted`, `--line`, `--lime`) that is
re-themed twice: first to a cool blue, then to the shipping gold
(`--lime: #ffdc94`, `--panel: #160f0bea`). JS writes `--seat-free` / `--seat-taken`
for the legend dots.

---

## 3. The 3D engine

`client/src/stadium/cairo.js` (~1 880 lines) is the whole venue.

### Constants

| Name | Meaning |
| --- | --- |
| `PITCH` | 52.5 × 34 m half-extents |
| `RX, RZ, RC` | bowl inner rounded rectangle: 92 × 61 m, corner radius 49 |
| `SEAT_PITCH`, `BLOCK_SEATS`, `AISLE` | 0.5 m, ~200 seats, 0.7 m half-width |
| `T1`, `T2` | lower tier 24 rows; upper tier 30 rows |
| `VIP_D`, `FACADE_D` | hospitality band and facade offsets |
| `HQ_DELAY` | 280 ms of stillness before the full-quality frame |

### Geometry pipeline

1. `frame(s)` — position/normal/tangent at arc-length `s` on the bowl path.
2. `P(s, d, y)` — world point offset `d` from the inner edge.
3. `terraceGeometry(t, s0, s1)` — one merged mesh per sector.
4. `makeBlocks(sec)` — splits a sector into lettered ~200-seat groups.
5. `seatMesh(sec, geo, mat)` — `InstancedMesh` with per-instance colour.

A seeded PRNG (`mulberry32`, seed 2026) makes the scene deterministic.

### Textures

All base textures are drawn into canvases at runtime: concrete albedo/roughness/
normal, grass with mowing stripes and FIFA markings, the eight-lane athletics
track, goal nets, the LED ribbon and the corner screen. Nothing is downloaded for
the base venue.

### Camera modes

| Mode | Control scheme |
| --- | --- |
| `overview` | Fixed zenith framing, controls disabled, up-vector flips in portrait |
| `sector` | Orbit clamped to azimuth ±1.13 rad, polar 0.18π…0.5π−0.03, distance 5–70 m |
| `block` | Tighter orbit, distance solved to fit the block on screen |
| `seat` | Free look — yaw ±1.5 rad (unlimited in LIVE), pitch −0.75…0.45, zoom 1–2.25× |
| `drone` / `pitch` | Custom spherical camera with auto-orbit (LIVE only) |

Transitions are `flyTo` tweens over position, target, up-vector and quaternion,
with an optional arc lift between overview and stand level.

### Selection

- **Sectors** — `Raycaster` against the 60 terrace meshes.
- **Blocks** — raycast against translucent per-sector area fills.
- **Seats** — an *analytic* ray-versus-point test with a pixel tolerance
  (22 px touch / 8 px mouse) and a "closest to tap, front seat wins" score. This
  deliberately avoids intersecting tens of thousands of triangles.

### Lighting

- `three/addons` **Sky** + one `DirectionalLight` sun (PCF soft shadows, ±140 m
  ortho frustum) + a hemisphere fill.
- Day: turbidity 5.5, rayleigh 1.6, exposure 0.6, bloom 0.12, background `#a7d6ff`.
- Night: near-vertical floodlight key, exposure 0.8, bloom 0.55, emissive VIP glass
  and LED ribbon, background `#05070c`.
- `shadowMap.autoUpdate = false`; shadows are re-rendered only on a lighting change.
- `location.hash === '#night'` clicks the light toggle once at start-up.

### Post-processing

`RenderPass → GTAOPass → UnrealBloomPass → OutputPass` on a half-float target with
MSAA. GTAO is enabled only at stand level; bloom only at night.

---

## 4. URL contract for `/cairo/`

| Parameter | Effect |
| --- | --- |
| `live=1` | Immersive tier: descent video, architecture pack, LIVE pack, chip dock, focus HUD, unlimited yaw |
| `view=drone` / `view=pitch` | Jump straight into a tour — honoured only with `live` |
| `seat=<sector>-<row>-<num>` | Deep link: `openSector → openBlock → sitAt` |
| `area=<Arabic name>` | Opens the first sector whose side matches |
| `tier=<Arabic tier name>` | Opens the first sector whose tier matches |
| `focus` | Starts in immersive focus mode (requires `seat` + `live`) |
| `#night` | Toggles night lighting once |

---

## 5. Server layer

| File | Role |
| --- | --- |
| `server/start.mjs` | Zero-dependency static server for `dist/`; `/cairo` → 302; `/api/events` always `503`; path allow-list plus `..` rejection |
| `server/api.mjs` | Express 5, `x-powered-by` disabled, `compression`, static hosting, optional `--watch-client` |
| `server/listen.mjs` | Binds `127.0.0.1` only, auto-increments the port on `EADDRINUSE` |
| `server/routes/events.mjs` | Validated read-only catalogue query, capped at 50 rows |

MongoDB is created lazily: `MONGODB_URI` unset ⇒ `db === null` ⇒ every catalogue
request answers `503 {error:"catalog_offline"}` without touching the network.

---

## 6. Build pipeline

```mermaid
flowchart LR
    P["client/public/**"] --> CP["scripts/copy.mjs<br/>cpSync → dist/"]
    A["client/src/main.jsx"] --> E1["esbuild --bundle --minify<br/>→ dist/ui.js"]
    CSS["client/src/ui.css"] --> TW["tailwindcss --minify<br/>→ dist/ui.css"]
    V["client/src/stadium/cairo.js"] --> E2["esbuild --format=esm --splitting<br/>→ dist/cairo/viewer.js + chunks"]
    CP --> OUT["dist/"]
    E1 --> OUT
    TW --> OUT
    E2 --> OUT
```

`dist/` is **not** cleaned automatically. Use `npm run clean && npm run build`
before publishing so stale hashed chunks do not ship.

---

## 7. Testing strategy

| Suite | Covers |
| --- | --- |
| `tests/events.test.mjs` | Catalogue contract: 503 without a DB, 400 before any DB work, filter shape, limit, projection, error sanitisation |
| `tests/static-server.test.mjs` | End-to-end preview server: entry documents, redirect, offline catalogue, path traversal, 404 |
| `tests/build.test.mjs` | Entry artifacts exist, every HTML asset reference resolves, no source maps in `dist/` |
| `tests/hygiene.test.mjs` | `.gitignore` coverage, `.env.example` inertness, credential scan across the tree, licence texts for every production dependency, no accidental open-source licence |

All four use `node:test` — no test framework dependency.

---

## 8. State and persistence

| Key | Store | Purpose |
| --- | --- | --- |
| `day` | `localStorage` | Theme |
| `lastSeat` | `localStorage` | Most recently viewed seat |
| `cairo.saved` | `localStorage` | Bookmarked seats |
| `cairo.compare.v1` | `localStorage` | Up to three 768 × 432 comparison snapshots |
| `filters` | `sessionStorage` | Booking filter values |

Nothing is sent to a server. Clearing site data clears all of it.
