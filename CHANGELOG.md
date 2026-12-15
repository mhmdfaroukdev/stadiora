# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/).

> **Note on history:** the application itself predates version control — the first
> commit in this repository publishes the existing, working codebase. Earlier
> iterations are therefore not represented below.

## [Unreleased]

### Added

- Professional repository structure for private GitHub hosting:
  `.github/` CI workflow, issue templates and pull request template.
- `README.md` rewritten in English with the project overview, real screenshots,
  technology stack, Mermaid architecture diagrams, installation, scripts, API
  reference, deployment, roadmap, limitations and credits.
- `docs/ARCHITECTURE.md` — engine, design system, camera model, URL contract,
  build pipeline and testing strategy.
- `docs/DEVELOPMENT.md` — toolchain, daily loop, screenshot regeneration and the
  offline asset pipeline.
- `docs/DEPLOYMENT.md` — Cloudflare Pages settings, optional backend, security
  boundary and a post-deploy verification checklist.
- `CONTRIBUTING.md`, `SECURITY.md`, `NOTICE.md` and `.editorconfig`.
- ESLint flat configuration (`eslint.config.mjs`) using espree with JSX enabled —
  correctness rules only, no formatting opinions.
- Automated tests under `tests/` using `node:test`:
  - `events.test.mjs` — catalogue API contract (503 offline, 400 before any DB
    work, filter shape, 50-row cap, sanitised failures).
  - `static-server.test.mjs` — end-to-end preview server, including path
    traversal refusal.
  - `build.test.mjs` — entry artifacts, resolvable HTML asset references and no
    source maps in `dist/`.
  - `hygiene.test.mjs` — `.gitignore` coverage, inert `.env.example`, credential
    scan, licence text for every production dependency, no accidental root
    `LICENSE`.
- `tools/screenshot.mjs` — dependency-free Chrome DevTools Protocol capture tool
  that starts its own preview server and waits on real DOM conditions; regenerates
  every image in `docs/screenshots/`.
- npm scripts: `lint`, `test`, `check`, `clean`, `shots`.
- `engines` (`node >= 22`) and a project `description` in `package.json`.

### Changed

- `package.json` renamed from `stadium360` to `stadiora` to match the repository.

### Security

- Verified no credentials, connection strings or private keys exist anywhere in
  the tree; `dist/` is re-scanned in CI before the artifact is uploaded.

[Unreleased]: https://github.com/mhmdfaroukdev/stadiora
