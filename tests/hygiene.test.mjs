/**
 * Repository hygiene and secret-scan checks.
 *
 * The repository is private and proprietary, but the build output is published
 * to a static host, so credentials must never enter the tree in the first
 * place. These tests fail the build if that changes.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const IGNORED_DIRS = new Set(["node_modules", "dist", "runtime", ".git"]);

/** Secret shapes that must never appear anywhere in the tree. */
const SECRET_PATTERNS = [
  ["MongoDB connection string with credentials", /mongodb(?:\+srv)?:\/\/[^\s"'@]+:[^\s"'@]+@/i],
  ["private key block", /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/],
  ["GitHub token", /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/],
  ["AWS access key id", /\bAKIA[0-9A-Z]{16}\b/],
  ["OpenAI style secret key", /\bsk-[A-Za-z0-9]{32,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["Slack token", /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/],
];

function sourceFiles(dir = ROOT, out = []) {
  for (const entry of readdirSync(dir)) {
    if (IGNORED_DIRS.has(entry)) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) sourceFiles(path, out);
    else out.push(path);
  }
  return out;
}

test("environment files are ignored and never committed", () => {
  const gitignore = readFileSync(join(ROOT, ".gitignore"), "utf8").split(/\r?\n/);
  const rules = gitignore.map((line) => line.trim()).filter(Boolean);
  for (const rule of ["node_modules/", "dist/", ".env", ".env.*", "!.env.example", "runtime/node.exe"]) {
    assert.ok(rules.includes(rule), `.gitignore is missing "${rule}"`);
  }
  assert.ok(rules.includes("!.env.example"), ".env.example must stay tracked");

  const envFiles = sourceFiles().filter((path) => /(^|[\\/])\.env(?!\.example$)/.test(path));
  assert.deepEqual(envFiles.map((path) => relative(ROOT, path)), []);
});

test(".env.example contains no credentials", () => {
  const example = readFileSync(join(ROOT, ".env.example"), "utf8");
  // Only inert literals are allowed: an empty value, a port number or a flag.
  const safeValue = /^(?:$|\d{1,5}|true|false)$/i;
  for (const line of example.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const [key, ...rest] = line.split("=");
    const value = rest.join("=").trim();
    assert.ok(key.trim().length > 0, "malformed line: " + line);
    assert.ok(safeValue.test(value), `${key.trim()} in .env.example must not carry a value`);
    assert.ok(!/:\/\//.test(value), `${key.trim()} looks like a URL`);
  }
  assert.match(example, /^MONGODB_URI=$/m);
});

test("no credentials are present anywhere in the tree", () => {
  const offenders = [];
  for (const path of sourceFiles()) {
    const relativePath = relative(ROOT, path);
    // Binary assets are skipped; they are generated or third-party media.
    if (/\.(png|jpg|jpeg|webp|glb|woff2?|mp4|blend|exe|zip)$/i.test(path)) continue;
    const text = readFileSync(path, "utf8");
    for (const [label, pattern] of SECRET_PATTERNS) {
      if (pattern.test(text)) offenders.push(`${relativePath}: ${label}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test("every production dependency keeps its license text", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const present = join(ROOT, "docs", "licenses");
  assert.ok(existsSync(present), "docs/licenses is missing");
  for (const name of Object.keys(pkg.dependencies)) {
    // Scoped packages keep their scope directory, e.g. @tailwindcss/cli.
    const entry = join(present, name);
    assert.ok(existsSync(entry), `docs/licenses is missing an entry for ${name}`);
    const file = readdirSync(entry).find((f) => /^licen[sc]e/i.test(f));
    assert.ok(file, `docs/licenses/${name} has no license file`);
    assert.ok(
      statSync(join(entry, file)).size > 100,
      `docs/licenses/${name}/${file} looks empty`,
    );
  }
});

test("the project is not published under an open-source license by accident", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.private, true);
  assert.equal(pkg.license, undefined, "no license may be declared without approval");
  assert.ok(!existsSync(join(ROOT, "LICENSE")), "a root LICENSE file requires explicit approval");
});
