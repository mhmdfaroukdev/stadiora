/**
 * Event catalogue API contract tests.
 *
 * The catalogue is optional. Without a database the endpoint must answer 503
 * with a stable error body. With a database it must reject malformed queries
 * with 400 before touching the collection, and must build a bounded,
 * Cairo-timezone-aware filter for well formed queries.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import express from "express";
import { registerEvents } from "../server/routes/events.mjs";

/** Minimal stand-in for the MongoDB `db` handle used by the route. */
function stubDb(rows = []) {
  const calls = [];
  return {
    calls,
    collection(name) {
      assert.equal(name, "events");
      return {
        find(filter, options) {
          const call = { filter, options, sort: null, limit: null };
          calls.push(call);
          return {
            sort(value) {
              call.sort = value;
              return this;
            },
            limit(value) {
              call.limit = value;
              return this;
            },
            async toArray() {
              return rows;
            },
          };
        },
      };
    },
  };
}

async function withApp(db, fn) {
  const app = express();
  registerEvents(app, db);
  const server = createServer(app).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    return await fn(base);
  } finally {
    server.close();
  }
}

test("answers 503 when no database is configured", async () => {
  await withApp(null, async (base) => {
    const res = await fetch(base + "/api/events");
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: "catalog_offline" });
  });
});

test("rejects malformed queries before touching the collection", async () => {
  const db = stubDb();
  await withApp(db, async (base) => {
    const bad = [
      "area=" + "x".repeat(81),
      "date=2026/12/24",
      "count=0",
      "count=9",
      "count=abc",
      "tier=" + "y".repeat(81),
    ];
    for (const query of bad) {
      const res = await fetch(base + "/api/events?" + query);
      assert.equal(res.status, 400, query);
    }
    assert.equal(db.calls.length, 0);
  });
});

test("builds a bounded filter and caps the result set", async () => {
  const db = stubDb([{ _id: "1", name: "Match", date: "2026-12-24" }]);
  await withApp(db, async (base) => {
    const res = await fetch(
      base +
        "/api/events?date=2026-12-24&count=4&area=" +
        encodeURIComponent("المنحنى") +
        "&tier=" +
        encodeURIComponent("المدرج العلوي"),
    );
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), [
      { _id: "1", name: "Match", date: "2026-12-24" },
    ]);

    const call = db.calls[0];
    assert.deepEqual(call.filter, {
      published: true,
      venue: "cairo",
      date: "2026-12-24",
      available: { $gte: 4 },
      area: "المنحنى",
      tier: "المدرج العلوي",
    });
    assert.deepEqual(call.options, { projection: { name: 1, date: 1 } });
    assert.deepEqual(call.sort, { date: 1 });
    assert.equal(call.limit, 50);
  });
});

test("defaults the date filter to today in the Cairo time zone", async () => {
  const db = stubDb();
  await withApp(db, async (base) => {
    const res = await fetch(base + "/api/events?count=1");
    assert.equal(res.status, 200);
    const filter = db.calls[0].filter;
    assert.equal(typeof filter.date, "object");
    assert.match(filter.date.$gte, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(filter.available, { $gte: 1 });
    assert.equal(filter.area, undefined);
    assert.equal(filter.tier, undefined);
  });
});

test("maps a database failure to 503 instead of leaking the error", async () => {
  const failing = {
    collection() {
      return {
        find() {
          return {
            sort() {
              return this;
            },
            limit() {
              return this;
            },
            async toArray() {
              throw new Error("connection string leaked?");
            },
          };
        },
      };
    },
  };
  await withApp(failing, async (base) => {
    const res = await fetch(base + "/api/events");
    assert.equal(res.status, 503);
    const body = await res.text();
    assert.ok(!body.includes("connection string"), body);
    assert.deepEqual(JSON.parse(body), { error: "catalog_offline" });
  });
});
