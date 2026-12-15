/**
 * Flat ESLint configuration for STADIORA.
 *
 * Parsing uses espree with JSX enabled, so no framework plugin is required.
 * The rule set is deliberately limited to correctness checks (undefined
 * variables, duplicate keys, unreachable code, empty error handling) and
 * deliberately avoids opinionated formatting rules, because the existing
 * source style is part of the shipped bundle.
 */

/** Browser globals used by the client bundles. */
const browser = {
  window: "readonly",
  document: "readonly",
  navigator: "readonly",
  location: "readonly",
  history: "readonly",
  localStorage: "readonly",
  sessionStorage: "readonly",
  performance: "readonly",
  matchMedia: "readonly",
  innerWidth: "readonly",
  innerHeight: "readonly",
  requestAnimationFrame: "readonly",
  cancelAnimationFrame: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  fetch: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  console: "readonly",
  alert: "readonly",
  confirm: "readonly",
  getComputedStyle: "readonly",
  CustomEvent: "readonly",
  Event: "readonly",
  MutationObserver: "readonly",
  ResizeObserver: "readonly",
  IntersectionObserver: "readonly",
  WebGLRenderingContext: "readonly",
  Image: "readonly",
  Audio: "readonly",
  HTMLCanvasElement: "readonly",
  HTMLElement: "readonly",
  Element: "readonly",
  Node: "readonly",
  Text: "readonly",
  crypto: "readonly",
  atob: "readonly",
  btoa: "readonly",
  queueMicrotask: "readonly",
  structuredClone: "readonly",
  addEventListener: "readonly",
  removeEventListener: "readonly",
  dispatchEvent: "readonly",
  devicePixelRatio: "readonly",
  screen: "readonly",
  scrollTo: "readonly",
  open: "readonly",
  close: "readonly",
  print: "readonly",
  process: "readonly",
  Buffer: "readonly",
  __dirname: "readonly",
  __filename: "readonly",
};

/** Node globals used by the server, scripts and tooling. */
const node = {
  process: "readonly",
  console: "readonly",
  Buffer: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  fetch: "readonly",
  WebSocket: "readonly",
  structuredClone: "readonly",
  globalThis: "readonly",
};

const correctness = {
  "no-undef": "error",
  "no-dupe-keys": "error",
  "no-dupe-else-if": "error",
  "no-dupe-class-members": "error",
  "no-duplicate-case": "error",
  "no-unreachable": "error",
  "no-unreachable-loop": "error",
  "no-unsafe-negation": "error",
  "no-constant-binary-expression": "error",
  "no-self-assign": "error",
  "no-self-compare": "error",
  "no-template-curly-in-string": "error",
  "use-isnan": "error",
  "valid-typeof": "error",
  "require-atomic-updates": "off",
  "no-empty": ["error", { allowEmptyCatch: true }],
  "no-unused-vars": [
    "warn",
    {
      args: "after-used",
      argsIgnorePattern: "^_",
      varsIgnorePattern: "^_",
      caughtErrors: "none",
      ignoreRestSiblings: true,
    },
  ],
};

export default [
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "runtime/**",
      "docs/**",
      "client/public/cairo/fonts/**",
    ],
  },
  {
    files: ["**/*.{js,jsx,mjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: browser,
    },
    rules: correctness,
  },
  {
    files: [
      "server/**/*.mjs",
      "scripts/**/*.mjs",
      "tools/**/*.mjs",
      "tests/**/*.mjs",
    ],
    languageOptions: { globals: node },
    rules: correctness,
  },
  {
    // ESLint's core scope analysis does not treat JSX element references as
    // variable usage, so `no-unused-vars` would flag every imported icon.
    files: ["**/*.jsx"],
    rules: { "no-unused-vars": "off" },
  },
];
