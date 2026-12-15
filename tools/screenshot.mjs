/**
 * Real-screenshot capture for documentation.
 *
 * Drives a local headless Chrome instance over the Chrome DevTools Protocol so
 * the cinematic intro, WebGL scene and camera transitions can settle in real
 * time before each frame is captured. No third-party dependency is required:
 * Node ships with fetch and WebSocket.
 *
 *   node tools/screenshot.mjs                 # capture every scenario
 *   node tools/screenshot.mjs homepage day    # capture a subset
 *
 * Starts a preview server when one is not already running, so `npm run shots`
 * works on its own after `npm run build`.
 *
 * Output: docs/screenshots/<scenario>.png
 */
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const OUT = join(ROOT, "docs", "screenshots");
const PORT = 9333;
const PROFILE = join(tmpdir(), "stadiora-shot-profile");

const CHROME =
  process.env.CHROME_PATH ||
  [
    `${process.env["PROGRAMFILES"] || "C:/Program Files"}/Google/Chrome/Application/chrome.exe`,
    `${process.env["PROGRAMFILES(X86)"] || "C:/Program Files (x86)"}/Google/Chrome/Application/chrome.exe`,
    `${process.env["PROGRAMFILES(X86)"] || "C:/Program Files (x86)"}/Microsoft/Edge/Application/msedge.exe`,
  ].find((p) => existsSync(p));

let BASE = process.env.STADIORA_URL || "http://127.0.0.1:3000";

/**
 * Each scenario: the URL to load, a `until` expression polled until it turns
 * truthy (capped by `wait` milliseconds), an optional `settle` delay so camera
 * tweens finish, and an optional in-page `script` evaluated before capture.
 */
const SITE_READY = "!!document.querySelector('.present')";
const SCENE_READY = "!!document.querySelector('#loading.is-done')";

const SCENARIOS = {
  "01-homepage": { url: "/", until: SITE_READY, wait: 15000, settle: 2500 },
  "02-cinematic-intro": { url: "/", wait: 1500 },
  "03-day-mode": {
    url: "/",
    until: SITE_READY,
    wait: 15000,
    settle: 2500,
    script: "localStorage.day='1';document.querySelector('main').classList.add('day')",
  },
  "04-stadium-overview": { url: "/cairo/", until: SCENE_READY, wait: 60000, settle: 3500 },
  "05-section-selection": {
    url: "/cairo/?area=" + encodeURIComponent("الدرجة الأولى"),
    until: SCENE_READY,
    wait: 60000,
    settle: 6000,
  },
  "06-night-mode": {
    url: "/cairo/?seat=101-10-5#night",
    until: SCENE_READY,
    wait: 60000,
    settle: 6000,
  },
  "07-live-experience": { url: "/cairo/?live=1", until: SCENE_READY, wait: 120000, settle: 6000 },
  "08-seat-preview": {
    url: "/cairo/?seat=101-10-5",
    until: SCENE_READY,
    wait: 60000,
    settle: 6000,
  },
  "09-pitch-level": {
    url: "/cairo/?live=1&view=pitch",
    until: SCENE_READY,
    wait: 120000,
    settle: 7000,
  },
  "10-aerial-tour": {
    url: "/cairo/?live=1&view=drone",
    until: SCENE_READY,
    wait: 120000,
    settle: 7000,
  },
  "11-earth-transition": { url: "/cairo/?live=1", wait: 5000 },
  "12-mobile-homepage": {
    url: "/",
    until: SITE_READY,
    wait: 15000,
    settle: 2500,
    mobile: true,
  },
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function launchChrome() {
  await rm(PROFILE, { recursive: true, force: true });
  const child = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=" + PORT,
      "--remote-allow-origins=*",
      "--user-data-dir=" + PROFILE,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--hide-scrollbars",
      "--enable-unsafe-swiftshader",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--window-size=1600,1000",
      "--force-device-scale-factor=1",
      "about:blank",
    ],
    { stdio: "ignore", windowsHide: true },
  );
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return child;
    } catch {}
    await sleep(250);
  }
  throw new Error("Chrome DevTools endpoint did not come up");
}

async function openTab(url) {
  const r = await fetch(
    `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`,
    { method: "PUT" },
  );
  if (!r.ok) throw new Error("could not open tab: " + r.status);
  return r.json();
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

/** Reuse an already running preview server, otherwise start one for this run. */
async function ensureServer() {
  try {
    const res = await fetch(BASE + "/");
    if (res.ok) return null;
  } catch {}

  const child = spawn(process.execPath, [join(ROOT, "server", "start.mjs")], {
    cwd: ROOT,
    env: { ...process.env, PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  const url = await new Promise((resolve, reject) => {
    let buffer = "";
    const timer = setTimeout(
      () => reject(new Error("preview server did not start:\n" + buffer)),
      15000,
    );
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      const match = buffer.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (match) {
        clearTimeout(timer);
        resolve(match[0]);
      }
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      reject(new Error("preview server exited with " + code)),
    );
  });
  console.log("started preview server at " + url);
  return { child, url };
}

/** Poll a page expression until it is truthy, or until the timeout expires. */
async function waitFor(cdp, expression, timeout) {
  const deadline = Date.now() + timeout;
  for (;;) {
    try {
      const { result } = await cdp.send("Runtime.evaluate", {
        expression,
        returnByValue: true,
      });
      if (result && result.value) return true;
    } catch {}
    if (Date.now() >= deadline) return false;
    await sleep(400);
  }
}

async function main() {
  const wanted = process.argv.slice(2);
  const picks = wanted.length
    ? Object.entries(SCENARIOS).filter(([name]) => wanted.some((w) => name.includes(w)))
    : Object.entries(SCENARIOS);
  if (!picks.length) throw new Error("no scenario matched " + wanted.join(" "));

  await mkdir(OUT, { recursive: true });
  const managed = await ensureServer();
  if (managed) BASE = managed.url;
  const chrome = await launchChrome();
  try {
    for (const [name, cfg] of picks) {
      const target = await openTab(BASE + cfg.url);
      const ws = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => {
        ws.addEventListener("open", resolve, { once: true });
        ws.addEventListener("error", () => reject(new Error("CDP socket error")), {
          once: true,
        });
      });
      const cdp = new CDP(ws);
      await cdp.send("Page.enable");
      await cdp.send("Runtime.enable");
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: cfg.mobile ? 430 : 1600,
        height: cfg.mobile ? 932 : 1000,
        deviceScaleFactor: 1,
        mobile: !!cfg.mobile,
      });

      // Navigate again so the load event is observed on this connection.
      await cdp.send("Page.navigate", { url: BASE + cfg.url });
      if (cfg.until) {
        const ready = await waitFor(cdp, cfg.until, cfg.wait);
        if (!ready) console.warn(`  ! ${cfg.until} not satisfied within ${cfg.wait}ms`);
        await sleep(cfg.settle ?? 1500);
      } else {
        await sleep(cfg.wait);
      }

      if (cfg.script) {
        await cdp.send("Runtime.evaluate", { expression: cfg.script });
        await sleep(2500);
      }

      const { data } = await cdp.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: false,
      });
      await writeFile(join(OUT, name + ".png"), Buffer.from(data, "base64"));
      console.log("captured " + name + ".png");
      ws.close();
      await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`);
    }
  } finally {
    chrome.kill();
    if (process.platform === "win32") {
      spawn("taskkill", ["/PID", String(chrome.pid), "/T", "/F"], { stdio: "ignore" });
    }
    managed?.child.kill();
    await rm(PROFILE, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
