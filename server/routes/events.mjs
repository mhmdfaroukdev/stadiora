export function registerEvents(app, db) {
  app.get("/api/events", async (req, res) => {
    if (!db) return res.status(503).json({ error: "catalog_offline" });
    const { date, count, area, tier } = req.query;
    if (
      [date, count, area, tier].some(
        (v) => v !== undefined && (typeof v !== "string" || v.length > 80),
      ) ||
      (date && !/^\d{4}-\d\d-\d\d$/.test(date)) ||
      (count && !/^[1-8]$/.test(count))
    )
      return res.sendStatus(400);
    const filter = {
      published: true,
      venue: "cairo",
      date: date || {
        $gte: new Date().toLocaleDateString("sv-SE", {
          timeZone: "Africa/Cairo",
        }),
      },
      available: { $gte: Number(count || 1) },
    };
    if (area) filter.area = area;
    if (tier) filter.tier = tier;
    try {
      res.json(
        await db
          .collection("events")
          .find(filter, { projection: { name: 1, date: 1 } })
          .sort({ date: 1 })
          .limit(50)
          .toArray(),
      );
    } catch {
      res.status(503).json({ error: "catalog_offline" });
    }
  });
}
