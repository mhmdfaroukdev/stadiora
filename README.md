<p align="center">
  <img src="docs/screenshots/04-stadium-overview.png" alt="STADIORA — Cairo International Stadium in WebGL" width="100%" />
</p>

<h1 align="center">STADIORA</h1>

<p align="center">
  <b>See Your Seat. Feel The Stadium.</b>
</p>

<p align="center">
  An immersive 3D stadium exploration and interactive seat-preview platform built with
  React, Three.js, WebGL and the MERN stack — featuring a cinematic Earth-to-Cairo
  introduction and real-time rendering.
</p>

<p align="center">
  <a href="https://stadiumx.stadiora.workers.dev/"><b>Live preview ↗</b></a>
  &nbsp;·&nbsp;
  <a href="#installation"><b>Run locally</b></a>
  &nbsp;·&nbsp;
  <a href="docs/ARCHITECTURE.md"><b>Architecture</b></a>
</p>

<p align="center">
  <img src="client/public/favicon.svg" width="72" height="72" alt="STADIORA logo" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Three.js-0.170-049EF4?logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/WebGL-2-990000?logo=webgl&logoColor=white" alt="WebGL" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-22+-339933?logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Build-esbuild-FFCF00?logo=esbuild&logoColor=black" alt="esbuild" />
  <img src="https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white" alt="CI" />
  <img src="https://img.shields.io/badge/License-Private-ffda91?style=flat&labelColor=100905" alt="Private licence" />
</p>

<p align="center">
  <sub>Built by <a href="https://github.com/mhmdfaroukdev">Mohamed Farouk</a> ·
  <a href="NOTICE.md">Third-party notices</a> ·
  <a href="SECURITY.md">Security</a></sub>
</p>

---

> **Demo status — under active development.**
> STADIORA is a work in progress and this repository publishes the current
> **demo** of the experience. The 3D stadium viewer, seat preview, tours,
> lighting and LIVE mode are functional today, while ticketing, accounts,
> payment and additional venues are **not implemented yet**. Expect breaking
> changes between updates. See [Roadmap](#roadmap) for what is planned and
> [Current limitations](#current-limitations) for what the demo intentionally
> does not do.

---

## Table of contents

- [Overview](#overview)
- [Key features](#key-features)
- [Screenshots](#screenshots)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Interactive 3D rendering](#interactive-3d-rendering)
- [Camera and seat selection](#camera-and-seat-selection)
- [The LIVE experience](#the-live-experience)
- [Performance optimisation](#performance-optimisation)
- [Installation](#installation)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [Project structure](#project-structure)
- [API documentation](#api-documentation)
- [Deployment](#deployment)
- [Browser compatibility](#browser-compatibility)
- [Roadmap](#roadmap)
- [Current limitations](#current-limitations)
- [Third-party credits](#third-party-credits)
- [Author](#author)

---

## Overview

**STADIORA** lets a supporter sit in a stadium before buying a ticket. It renders a
procedural, GPU-instanced model of **Cairo International Stadium** in the browser,
walks the visitor from a cinematic globe descent into the bowl, and hands them a
first-person camera anchored to an individual seat.

Two applications ship in one static bundle:

| Entry point | Stack | Purpose |
| --- | --- | --- |
| `/` | React 19 + Tailwind CSS 4 | Landing page, animated intro, booking filters, saved-seat profile, dialogs |
| `/cairo/` | Vanilla Three.js + WebGL 2 | The stadium itself: overview map → sector → block → seat, tours and LIVE |

They are stitched together with full-page navigations and `localStorage` hand-off,
which keeps the 3D bundle lazy: **three.js is never downloaded on the landing page**.

> **Honest scope.** The stadium is a *procedural and estimated* representation.
> Seat numbering, capacities and sight lines are not official. There is no payment
> processing, no authentication and no live ticket inventory — the catalogue API is
> an optional, read-only preview. See [Current limitations](#current-limitations).

---

## Key features

**Landing experience**

- Cinematic website introduction, auto-dismissed and skipped on back-navigation
- Premium glassmorphism interface with a day/night theme that persists
- Animated navigation, `/` keyboard search shortcut and a custom back stack
- Bilingual Arabic / English interface
- Ticket search with a Cairo-timezone calendar, party size, area and category filters

**3D stadium**

- Procedural bowl: two tiers, aisles, nosings, VIP glazing, LED ribbon, corner screens
- Procedural pitch: mowing stripes, FIFA markings, eight-lane athletics track, nets, dugouts
- Overview map → sector → block → seat drill-down with tweened camera flights
- First-person seat preview with 360° look, sit / stand and magnification
- Day and night lighting with a physically based sky, bloom and cached shadow maps
- Seat comparison (up to three saved views) and local seat bookmarks
- Aerial drone tour and pitch-level tour with an auto-orbit toggle
- High-resolution image export rendered as a 4 × 4 tile mosaic at 9600 × 5400
- Deep links: `?seat=`, `?area=`, `?tier=`, `?view=drone|pitch`, `?focus`, `#night`

**LIVE**

- Earth → Egypt → Cairo orbital descent intro
- OpenStreetMap-derived exterior context, plaza, trees and the roof pavilion GLB
- Floodlight towers, horizon sky dome and photo-based turf/concrete overlays
- Seat-number labels and soft foot shadows for seats near the selected one

---

## Screenshots

All images below are **real captures of the running application**, taken by
[`tools/screenshot.mjs`](tools/screenshot.mjs) against a local build. Nothing is
mocked up.

| | |
| :---: | :---: |
| ![Landing page](docs/screenshots/01-homepage.png) | ![Day mode](docs/screenshots/03-day-mode.png) |
| **Landing page (night)** | **Day mode** |
| ![Cinematic intro](docs/screenshots/02-cinematic-intro.png) | ![Earth transition](docs/screenshots/11-earth-transition.png) |
| **Cinematic introduction** | **Earth → Cairo transition** |
| ![Stadium overview](docs/screenshots/04-stadium-overview.png) | ![Section selection](docs/screenshots/05-section-selection.png) |
| **Stadium overview** | **Section selection** |
| ![Seat preview](docs/screenshots/08-seat-preview.png) | ![Night mode](docs/screenshots/06-night-mode.png) |
| **First-person seat view** | **Night lighting** |
| ![LIVE experience](docs/screenshots/07-live-experience.png) | ![Pitch level](docs/screenshots/09-pitch-level.png) |
| **LIVE experience** | **Pitch-level exploration** |
| ![Aerial tour](docs/screenshots/10-aerial-tour.png) | ![Mobile](docs/screenshots/12-mobile-homepage.png) |
| **Aerial stadium tour** | **Mobile layout** |

Regenerate every capture with:

```powershell
npm run build
npm run shots          # needs Chrome or Edge; starts a preview server if none is running
```

---

## Technology stack

| Technology | Role |
| --- | --- |
| React 19 | Landing page components, dialog-based page system, state |
| Tailwind CSS 4 | Utility layer compiled by the Tailwind CLI |
| Three.js 0.170 | Scene graph, instancing, PBR materials, sky, controls |
| WebGL 2 | GPU rendering, render targets, MSAA, post-processing |
| Modern JavaScript (ESM) | Application logic across client, server and tooling |
| Node.js 22+ | Runtime for the server, build scripts and tests |
| Express 5 | Static hosting plus the optional catalogue API |
| MongoDB (optional) | Read-only event catalogue, never required for preview |
| esbuild | Bundling, minification and code splitting |
| Lucide React | Icon set |
| Blender 4.3 → GLB | Roof pavilion model |
| Python | Offline asset generators (OSM processing, orbit frames) |
| OpenStreetMap | Stadium footprint and surrounding grounds (ODbL) |
| Poly Haven (CC0) | Sky and surface textures for LIVE |
| GitHub Actions | Continuous integration |
| Cloudflare Pages | Target static host |

**Graphics techniques in use:** physically based rendering, instanced rendering,
procedural geometry, raycasting, ambient occlusion (GTAO), bloom, dynamic lighting,
shadow mapping, camera interpolation, texture mapping, adaptive rendering and
post-processing.

---

## Architecture

```mermaid
flowchart TB
    subgraph Client["Static client (dist/)"]
        A["/ — React landing page<br/>ui.js + ui.css"] -->|"location.assign('cairo/?…')"| B
        B["/cairo/ — Three.js viewer<br/>viewer.js + hashed chunks"]
        B --> C["architecture.js<br/>OSM exterior + pavilion.glb"]
        B --> D["live.js / presence.js<br/>floodlights, sky, labels"]
        B --> E["descent.js<br/>Earth → Cairo video"]
    end

    subgraph Server["Node server (optional)"]
        F["server/start.mjs<br/>dependency-free static preview"]
        G["server/api.mjs<br/>Express + compression"]
        H["GET /api/events<br/>read-only catalogue"]
        I[("MongoDB<br/>optional")]
    end

    A -->|"GET /api/events"| G
    G --> H
    H -.->|"MONGODB_URI unset → 503"| H
    H --> I

    B -.->|"same origin, no API calls"| Client
```

```mermaid
flowchart LR
    O["Overview<br/>(zenith map)"] -->|"tap sector"| S["Sector<br/>orbit, clamped azimuth"]
    S -->|"tap block"| K["Block<br/>lettered groups A, B, C …"]
    K -->|"tap seat"| P["Seat<br/>first-person look"]
    P -->|"back"| K
    K -->|"back"| S
    S -->|"back"| O
    O -->|"LIVE"| T["Drone tour / Pitch tour"]
```

```mermaid
flowchart TB
    U["URL parameters"] --> R["restoreView()"]
    R --> R1["?seat=101-10-5<br/>openSector → openBlock → sitAt"]
    R --> R2["?area= / ?tier=<br/>first matching sector"]
    R --> R3["?view=drone|pitch<br/>chooseView() (LIVE only)"]
    R --> R4["#night<br/>click #btnLight once"]
    U --> R5["?live=1<br/>lazy-import architecture + live packs"]
```

Deeper detail lives in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Interactive 3D rendering

Nothing in the stadium is a downloaded mesh. `client/src/stadium/cairo.js` builds
the entire venue from a rounded-rectangle bowl path:

1. **Bowl path** — an analytic rounded rectangle (`addLine` / `addArc`) produces a
   single perimeter length `PERIM`; every element is placed by arc-length offset
   from it, so geometry stays consistent through the corners.
2. **Sectors** — each sector is one merged `BufferGeometry` containing treads,
   risers, the front wall, the back walkway and the upper-tier parapet.
3. **Blocks** — sectors are split into roughly 200-seat lettered groups.
4. **Seats** — every seat is a real instanced object carrying `sector`, `row` and
   `number`, so a seat is always addressable for ticketing later.
5. **Textures** — concrete, grass, markings, nets, LED ribbons and corner screens
   are drawn into canvases at runtime; no texture downloads are required for the
   base venue.

**Two levels of detail.** A cheap two-quad seat is instanced for *all* sectors;
the fully moulded seat (shell, pedestal, arm, foot) is instantiated **only for the
sector that is currently open**, and disposed when it closes.

**Picking** uses two strategies: a raycast against the 60 terrace meshes for
sectors, and an analytic ray-versus-point test with a pixel tolerance (22 px touch,
8 px mouse) for seats — far cheaper than intersecting tens of thousands of
triangles.

---

## Camera and seat selection

Every transition is a `flyTo` tween interpolating position, target, up-vector and
quaternion along an eased arc.

| Mode | Controls | Notes |
| --- | --- | --- |
| Overview | none | Zenith framing computed from FOV and aspect; up-vector flips in portrait |
| Sector | clamped orbit | Azimuth ±1.13 rad, polar limited, target clamped inside the sector |
| Block | clamped orbit | Tighter radius, fit-to-view distance solved by binary search |
| Seat | drag to look | Yaw ±1.5 rad (unlimited in LIVE), pitch −0.75…0.45, zoom 1–2.25× |
| Drone / Pitch | custom spherical | Distance 168–530 m for drone; eye height 1.68 m for pitch |

A spring-arm collision pass (`keepInFrontOfStands`) keeps the camera from passing
through the seating, and `setViewOffset` compensates the aspect ratio so the side
panel never covers the subject.

---

## The LIVE experience

`?live=1` switches the viewer into its immersive tier:

1. `descent.js` plays the orbital sequence (globe → Egypt → Cairo) and releases
   the viewer only once the loading screen reports ready.
2. `architecture.js` adds the OpenStreetMap-derived apron, outer wall, 320 instanced
   windows, 160 columns, triangulated building and green polygons, tree crowns with
   baked soft shadows, and the Blender-built `pavilion.glb` roof.
3. `live.js` adds four 51 m floodlight masts with instanced lamps and additive
   glow sprites, perimeter fittings and a night horizon dome.
4. `presence.js` composites CC0 photo skies, blends turf and cement overlays onto
   the procedural textures, and draws seat-number labels plus soft foot shadows for
   seats within 9 m of the selected one.

LIVE is loaded **lazily**: the `architecture` and `live` chunks are separate esbuild
outputs that are only requested when the parameter is present.

---

## Performance optimisation

These are the techniques implemented in the code — not measured benchmarks:

- **Instancing everywhere** — seats, aisle steps, nosings, mullions, bulbs,
  handrails, windows, columns, trees, shadow sprites and floodlight lamps are all
  `InstancedMesh`.
- **Two-tier rendering** — a cheap frame while the camera moves, and a full
  `EffectComposer` frame 280 ms after the camera settles.
- **Adaptive pixel ratio with a pixel budget** — device pixel ratio is capped and
  then reduced further so the frame buffer never exceeds a fixed pixel count.
- **Software-renderer / low-memory tier** — SwiftShader or `deviceMemory ≤ 4`
  disables shadows and the composer, lowers anisotropy, MSAA and grass density, and
  coarsens seat curves.
- **Cached shadow maps** — `shadowMap.autoUpdate` is off; shadows are re-rendered
  only when the lighting changes.
- **Cached ambient occlusion** — the GTAO pass re-runs normal/depth only when the
  camera matrix or the AO version changes.
- **Bloom only at night** — the daylight bloom pass is disabled (its cost is
  recorded in an inline comment).
- **Lazy code splitting** — three.js, the architecture pack and the LIVE pack are
  separate chunks; the landing page never loads them.
- **Deterministic procedural generation** — a seeded PRNG (`mulberry32`) keeps
  geometry stable between sessions without storing large buffers.

---

## Installation

**Requirements:** Node.js 22 or newer (24 LTS recommended), npm 10+.

```bash
git clone https://github.com/mhmdfaroukdev/stadiora.git
cd stadiora
npm ci
npm run build
npm start
```

`npm start` serves `dist/` on `http://127.0.0.1:3000` and opens your browser. The
port auto-increments if 3000 is taken.

### Development

```powershell
npm.cmd install
npm.cmd run dev
```

`npm run dev` builds, then runs the Express server with `--watch-client`, which
rebuilds on every change under `client/`. Refresh the browser after a rebuild;
restart the server after changing anything under `server/`.

> On Windows PowerShell, call `npm.cmd` if your execution policy blocks `npm.ps1`.

### Windows preview shortcut

`START.cmd` runs the bundled `runtime/node.exe` (22.16.0) against
`server/start.mjs` with no dependency installation at all. The bundled binary is
git-ignored.

---

## Environment variables

Copy `.env.example` to `.env`. Every value is optional — the app runs fully without it.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port for the local server. Auto-increments when busy. |
| `MONGODB_URI` | *(empty)* | Connection string for the read-only event catalogue. Leave empty for preview; `/api/events` then answers `503 catalog_offline`. |

`.env` is git-ignored and must never be committed. The build never inlines either
value into client code — the server reads them at runtime only.

---

## Available scripts

| Command | What it does |
| --- | --- |
| `npm run build` | Copies `client/public` → `dist`, bundles React with esbuild, compiles Tailwind, bundles the 3D viewer with code splitting |
| `npm start` | Dependency-free static preview server of `dist/`, opens a browser |
| `npm run server` | Express server with compression, static hosting and the catalogue API |
| `npm run dev` | Build + Express + rebuild-on-change for `client/` |
| `npm run lint` | ESLint over all JavaScript, JSX and ESM sources |
| `npm test` | `node --test` — API contract, static server, build output and repo hygiene tests |
| `npm run check` | `lint` → `build` → `test` in one pass |
| `npm run clean` | Deletes `dist/` |
| `npm run shots` | Regenerates every screenshot in `docs/screenshots/` (needs a running server and Chrome/Edge) |

---

## Project structure

```
stadiora/
├── .github/
│   ├── workflows/ci.yml            # lint → build → test → verify dist
│   ├── ISSUE_TEMPLATE/             # bug report + feature request
│   └── pull_request_template.md
├── client/
│   ├── public/                     # copied verbatim into dist/
│   │   ├── index.html              # landing entry
│   │   ├── back.css, credits.html, favicon.svg, *.webp
│   │   └── cairo/
│   │       ├── index.html          # 3D entry (noindex)
│   │       ├── descent.js          # Earth → Cairo orbital intro
│   │       ├── orbit.mp4, pavilion.glb, css/, fonts/, lighting/
│   └── src/
│       ├── App.jsx                 # dialog page system, history trail, filters
│       ├── main.jsx                # React root
│       ├── ui.css                  # design tokens, glassmorphism, Tailwind
│       ├── components/             # Navbar, Hero, Intro, ExploreCards, SeatList
│       └── stadium/
│           ├── cairo.js            # scene, seats, camera, picking, export
│           ├── architecture.js     # OSM exterior + pavilion (LIVE only)
│           ├── live.js             # floodlights, horizon, fittings (LIVE only)
│           ├── presence.js         # sky, material overlays, seat labels
│           └── back.js             # shared back-button press animation
├── server/
│   ├── start.mjs                   # zero-dependency static preview server
│   ├── api.mjs                     # Express app + static hosting
│   ├── listen.mjs                  # port selection, localhost binding
│   └── routes/events.mjs           # GET /api/events with input validation
├── scripts/                        # copy.mjs, watch.mjs (build helpers)
├── tools/
│   ├── screenshot.mjs              # CDP screenshot capture for docs
│   └── assets/                     # OSM extract, Python generators, Blender file
├── tests/                          # node:test suites
├── docs/
│   ├── screenshots/                # real captures used by this README
│   ├── licenses/                   # third-party licence texts
│   ├── ARCHITECTURE.md
│   ├── DEVELOPMENT.md
│   └── DEPLOYMENT.md
├── .editorconfig
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── eslint.config.mjs
├── netlify.toml
├── NOTICE.md
├── package.json
├── README.md
├── SECURITY.md
└── vercel.json
```

Only directories with a real purpose exist; there are no empty placeholders.

---

## API documentation

### `GET /api/events`

Read-only event catalogue. Available only when `server/api.mjs` is running **and**
`MONGODB_URI` is set.

**Query parameters**

| Name | Type | Constraint | Notes |
| --- | --- | --- | --- |
| `date` | `YYYY-MM-DD` | must match `^\d{4}-\d\d-\d\d$` | Defaults to today in `Africa/Cairo` |
| `count` | integer | `1`–`8` | Minimum number of available seats |
| `area` | string | ≤ 80 chars | e.g. `الدرجة الأولى` |
| `tier` | string | ≤ 80 chars | `المدرج السفلي` or `المدرج العلوي` |

**Responses**

| Status | Body | When |
| --- | --- | --- |
| `200` | `[{ _id, name, date }, …]` | Success, capped at 50 rows sorted by date |
| `400` | *(empty)* | Any parameter fails validation |
| `503` | `{ "error": "catalog_offline" }` | No database configured, or the query failed |

Only `published` events for `venue: "cairo"` are returned. Errors never leak
driver details. The preview server (`npm start`) always answers `503` for this
route by design.

---

## Deployment

Full instructions are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

**Frontend (Cloudflare Pages)**

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | `22` or `24` |

The static host serves only `dist/`. It has **no database and no secrets** — the
`/api/events` route is not present there, and the UI degrades to its
"catalogue offline" state, which is the intended behaviour.

**Backend** (optional): deploy `server/api.mjs` to any Node host, set
`MONGODB_URI` server-side, and never expose it to the browser.

`vercel.json` and `netlify.toml` are pre-configured for the same `dist` output.

---

## Browser compatibility

| Browser | Status |
| --- | --- |
| Chrome / Edge 110+ | Supported — primary development target |
| Firefox 115+ | Supported |
| Safari 16.4+ (macOS, iOS) | Supported; iOS pointer-capture cleanup and touch pick tolerances are implemented |
| Any WebGL 1/2 GPU | Required for `/cairo/` |
| Software renderers (SwiftShader, llvmpipe) | Supported via the automatic *lite* tier: reduced shadows, MSAA and pixel ratio |

The landing page has no WebGL dependency and degrades to a normal static site.
`prefers-reduced-motion` is honoured throughout: the intro shortens, camera flights
collapse to near-instant and decorative particles are disabled.

---

## Roadmap

Planned, **not implemented**:

- [ ] Additional venues beyond Cairo International Stadium
- [ ] Real ticket inventory, seat availability and pricing in the UI
- [ ] Authentication and persistent cross-device seat collections
- [ ] Checkout and payment processing
- [ ] Official seating charts and verified sight-line data
- [ ] Web Worker based geometry generation to shorten first paint
- [ ] PWA/offline support for the landing page

---

## Current limitations

Be aware of these before reading the screenshots as ground truth:

1. **The stadium model is procedural and estimated.** Seat counts, row numbering,
   capacities and sight lines are design estimates, not survey data. The in-app
   *Info* dialog states this to the user.
2. **No transactions.** There are no payments, no bookings and no authentication.
   Seats are stored in `localStorage` on the device only.
3. **The catalogue is optional.** Without `MONGODB_URI`, `/api/events` answers
   `503 catalog_offline` and the UI shows an explicit "database not connected"
   state.
4. **`server/start.mjs` never serves catalogue data** — it always answers `503`,
   by design.
5. **`dist/` is not cleaned between builds**, so stale hashed chunks can accumulate
   locally. Run `npm run clean && npm run build` before publishing.
6. **`date` is validated by format only**, not by calendar validity, and all other
   query values are validated by length.
7. **Font licensing is unresolved.** `NeueHaasDisplay*.woff2` is a commercial
   typeface with no redistribution licence recorded in this repository — see
   [`NOTICE.md`](NOTICE.md). Resolve this before sharing the build output.
8. **No animated GIF previews** are committed; recording them would require a
   video-encoding toolchain in CI. The static captures above are real.
9. **The custom README banner is not generated** — the README uses a real
   application capture as its hero image instead of a rendered marketing banner.

---

## Third-party credits

Full detail, including licence texts, is in [`NOTICE.md`](NOTICE.md) and
`client/public/credits.html` (also linked from the in-app *Info* dialog).

- **OpenStreetMap** — stadium footprint and grounds, © OpenStreetMap contributors,
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- **Poly Haven** — CC0 sky domes and surface textures used by LIVE
- **Solar System Scope** — Earth Day Map 8K, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Wikimedia Commons** — landing-page photography, per-image licences on the credits page
- **React, Three.js, Tailwind CSS, Express, MongoDB, esbuild, Lucide, compression**
  — licence texts in [`docs/licenses/`](docs/licenses)

This project is independent and is not endorsed by the stadium operator, any club
or any football association.

---

## Author

**Mohamed Farouk**

- GitHub: [github.com/mhmdfaroukdev](https://github.com/mhmdfaroukdev)
- Repository: [github.com/mhmdfaroukdev/stadiora](https://github.com/mhmdfaroukdev/stadiora) *(private)*
- Live preview: [stadiumx.stadiora.workers.dev](https://stadiumx.stadiora.workers.dev/)

Contributions are welcome — read [`CONTRIBUTING.md`](CONTRIBUTING.md) first.
