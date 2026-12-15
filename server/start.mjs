import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

const server = createServer(async (req, res) => {
  try {
    let path = new URL(req.url, "http://localhost").pathname;
    if (path === "/api/events") {
      res.writeHead(503, { "Content-Type": "application/json" });
      return res.end('{"error":"catalog_offline"}');
    }
    if (path === "/cairo") {
      res.writeHead(302, { Location: "/cairo/" });
      return res.end();
    }
    if (path.endsWith("/")) path += "index.html";
    if (!/^\/[a-zA-Z0-9_./-]+$/.test(path) || path.includes(".."))
      throw Error();
    const data = await readFile(new URL("../dist" + path, import.meta.url));
    res.writeHead(200, {
      "Content-Type": types[extname(path)] || "application/octet-stream",
      "Content-Length": data.length,
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
import { listenLocal } from "./listen.mjs";
listenLocal(server);
