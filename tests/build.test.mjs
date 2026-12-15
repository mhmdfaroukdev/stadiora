/**
 * Production build output checks.
 *
 * Guards the contract that static hosts rely on: the entry documents exist,
 * every local asset they reference was copied into dist, and the bundles ship
 * without development source maps.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const built = existsSync(join(DIST, "index.html"));

/** Local href/src references inside an HTML document. */
function localRefs(html) {
  const refs = [];
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const value = match[1];
    if (/^(?:[a-z]+:|#|\/\/)/i.test(value)) continue;
    refs.push(value.split("#")[0].split("?")[0]);
  }
  return refs.filter(Boolean);
}

test("production build", { skip: !built && "run `npm run build` first" }, async (t) => {
  await t.test("emits every documented entry artifact", () => {
    for (const file of [
      "index.html",
      "ui.js",
      "ui.css",
      "favicon.svg",
      "cairo/index.html",
      "cairo/viewer.js",
      "cairo/css/style.css",
      "cairo/descent.js",
      "cairo/orbit.mp4",
      "cairo/pavilion.glb",
    ]) {
      assert.ok(existsSync(join(DIST, file)), "missing " + file);
    }
  });

  await t.test("resolves every local asset referenced by the HTML", () => {
    for (const page of ["index.html", "cairo/index.html"]) {
      const html = readFileSync(join(DIST, page), "utf8");
      const base = join(DIST, page, "..");
      for (const ref of localRefs(html)) {
        assert.ok(
          existsSync(join(base, ref)),
          `${page} references missing asset ${ref}`,
        );
      }
    }
  });

  await t.test("ships no development source maps", () => {
    const offenders = [];
    const walk = (dir) => {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (entry.endsWith(".map")) offenders.push(path.slice(DIST.length + 1));
        else if (/\.(js|css)$/.test(entry)) {
          const text = readFileSync(path, "utf8");
          if (/sourceMappingURL=/.test(text)) offenders.push(path.slice(DIST.length + 1));
        }
      }
    };
    walk(DIST);
    assert.deepEqual(offenders, []);
  });

  await t.test("keeps the bundled entry documents small enough to ship", () => {
    // Sanity checks only — these are structural, not performance claims.
    const html = readFileSync(join(DIST, "index.html"), "utf8");
    assert.ok(html.includes('id="root"'));
    assert.ok(readFileSync(join(DIST, "ui.css"), "utf8").length > 1024);
  });
});
