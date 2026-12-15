/**
 * Static preview server integration tests (`npm start`).
 *
 * The preview server is dependency free and is also what the Cloudflare /
 * static build is validated against, so it is exercised end to end: it must
 * serve the built site, redirect the bare /cairo path, expose the optional
 * catalogue as offline, and refuse to leave the dist directory.
 *
 * Requires `npm run build` to have produced dist/ first.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BUILT = join(ROOT, "dist", "index.html");

function startPreviewServer() {
  const child = spawn(process.execPath, [join(ROOT, "server", "start.mjs")], {
    cwd: ROOT,
    env: { ...process.env, PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  const base = new Promise((resolve, reject) => {
    let buffer = "";
    const timer = setTimeout(
      () => reject(new Error("preview server did not start:\n" + buffer)),
      15000,
    );
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      const match = buffer.match(/http:\/\/127\.0\.0\.1:(\d+)\//);
      if (match) {
        clearTimeout(timer);
        resolve(`http://127.0.0.1:${match[1]}`);
      }
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      reject(new Error("preview server exited early with " + code)),
    );
  });

  return { child, base };
}

test("preview server", { skip: !existsSync(BUILT) && "run `npm run build` first" }, async (t) => {
  const { child, base } = startPreviewServer();
  t.after(() => child.kill());

  await t.test("serves the built homepage", async () => {
    const res = await fetch(await base);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /text\/html/);
    const html = await res.text();
    assert.match(html, /<div id="root">/);
  });

  await t.test("redirects the bare /cairo path", async () => {
    const res = await fetch((await base) + "/cairo", { redirect: "manual" });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), "/cairo/");
  });

  await t.test("serves the 3D entry point", async () => {
    const res = await fetch((await base) + "/cairo/");
    assert.equal(res.status, 200);
    assert.match(await res.text(), /viewer\.js/);
  });

  await t.test("marks the optional catalogue as offline", async () => {
    const res = await fetch((await base) + "/api/events");
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: "catalog_offline" });
  });

  await t.test("refuses path traversal", async () => {
    for (const path of ["/../.env", "/..%2f.env", "/%2e%2e/.env", "/./../../etc/passwd"]) {
      const res = await fetch((await base) + path, { redirect: "manual" });
      assert.notEqual(res.status, 200, path);
      assert.ok(res.status === 404 || res.status === 400, `${path} -> ${res.status}`);
    }
  });

  await t.test("answers 404 for unknown files", async () => {
    const res = await fetch((await base) + "/nope.js");
    assert.equal(res.status, 404);
  });
});
