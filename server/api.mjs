import compression from "compression";
import express from "express";
import { MongoClient } from "mongodb";
import { fileURLToPath } from "node:url";
const app = express(),
  db = process.env.MONGODB_URI
    ? new MongoClient(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 4000,
      }).db()
    : null;
app.disable("x-powered-by");
app.use(compression({ threshold: 1024 }));
import { registerEvents } from "./routes/events.mjs";
registerEvents(app, db);
app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
import { createServer } from "node:http";
import { listenLocal } from "./listen.mjs";
if (process.argv.includes("--watch-client"))
  await import("../scripts/watch.mjs");
listenLocal(createServer(app));
