# NOTICE

STADIORA is a **private, proprietary** project. No open-source licence is
granted for the source code in this repository. The notices below cover the
third-party material that is redistributed alongside it and must be preserved.

## Application dependencies

Licence texts for every production dependency are stored in
[`docs/licenses/`](docs/licenses):

| Package | Licence file |
| --- | --- |
| react, react-dom | `docs/licenses/react`, `docs/licenses/react-dom` |
| three | `docs/licenses/three` |
| tailwindcss, @tailwindcss/cli | `docs/licenses/tailwindcss`, `docs/licenses/@tailwindcss/cli` |
| express | `docs/licenses/express` |
| compression | `docs/licenses/compression` |
| mongodb | `docs/licenses/mongodb` |
| esbuild | `docs/licenses/esbuild` |
| lucide-react | `docs/licenses/lucide-react` |

`eslint` is a development-only dependency and is not shipped in `dist/`.

## Geodata

Stadium footprint, circulation paths, service roads, stairs, building outlines
and green areas are derived from OpenStreetMap.

> © OpenStreetMap contributors, available under the
> [Open Data Commons Open Database License (ODbL) v1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Source extract: `tools/assets/get4` (bounds 30.0670–30.0710 N, 31.3100–31.3140 E),
transformed into `tools/assets/outline.json` and `tools/assets/grounds.json`.
Attribution is also rendered at runtime on `client/public/credits.html`.

## Textures and environment maps (LIVE)

Sky domes and surface overlays bundled under `client/public/cairo/lighting/` are
CC0 sources from [Poly Haven](https://polyhaven.com):

- [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06)
- [Dikhololo Night](https://polyhaven.com/a/dikhololo_night)
- [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock)
- [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02)
- [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004)

## Orbital intro sequence

`client/public/cairo/orbit.mp4` is derived from the
[Solar System Scope Earth Day Map 8K](https://www.solarsystemscope.com/textures/)
© Solar System Scope, used under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and has been
reprojected, shaded and animated for the Cairo descent.

## Photography

Images on the landing page come from Wikimedia Commons; per-image credits and
licences are listed on `client/public/credits.html` (also reachable from the
in-app *Info* dialog):

| File | Author | Licence |
| --- | --- | --- |
| Panorma_Cairo_Stadium.jpg | Crosskimo | Public domain |
| Cairo_International_Stadium.JPG | ZamalekGuy | Public domain |
| Cairo_International_Stadium.jpg | Realman208 | CC BY-SA 3.0 |
| Afcon_u23_closing_ceremony1.jpg | Crosskimo | CC BY-SA 4.0 |
| Afcon_u23_closing_ceremony2.jpg | Crosskimo | CC BY-SA 4.0 |

Two further Commons photographs are used as **modelling references only** and
are not redistributed; their SHA-256 checksums are recorded in
`tools/assets/MODEL.md`.

## Models

- `client/public/cairo/pavilion.glb` is generated from `tools/assets/pavilion.blend`
  with Blender 4.3.2 (`tools/assets/pavilion.py`).
- All stadium, pitch, seating and furniture geometry is procedural and authored
  for this project.

## Fonts

- `client/public/cairo/fonts/cairo.woff2` is the **Cairo** typeface.
- `client/public/cairo/fonts/NeueHaasDisplayRoman.woff2` and
  `NeueHaasDisplayBold.woff2` are **Neue Haas Display**, a commercial typeface
  distributed under a desktop/webfont licence that is *not* recorded in this
  repository.

> **Open item:** confirm the webfont redistribution terms for Neue Haas Display
> before this repository or its build output is shared outside the authoring
> team. See `README.md` → *Current limitations*.

## Trademarks

"Cairo International Stadium" and the stadium's visual identity are the
property of their respective owners. This project is an independent,
non-affiliated visualisation and is not endorsed by the stadium operator or any
football club.
