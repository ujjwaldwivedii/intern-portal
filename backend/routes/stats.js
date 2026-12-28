const express = require("express");
const db = require("../db/connection");
const requireLogin = require("../middleware/auth");
const { today, isWeekend } = require("../utils/dates");

const router = express.Router();

router.get("/stats", requireLogin, (req, res) => {
  const intern = db.prepare("SELECT * FROM interns WHERE user_id = ?").get(req.user.userId);
  if (!intern) return res.status(403).json({ error: "Only interns have graphs" });

  const rows = db.prepare("SELECT work_date, status FROM attendance WHERE intern_id = ?").all(intern.intern_id);
  const statusOf = new Map(rows.map((r) => [r.work_date, r.status]));

  const now = today();
  const months = {};
  let total = 0;
  let done = 0;

  const d = new Date(intern.start_date);
  for (let date = intern.start_date; date <= intern.end_date; date = d.toISOString().slice(0, 10)) {
    d.setUTCDate(d.getUTCDate() + 1);
    total++;
    if (date <= now) done++;

    const status = statusOf.get(date);
    if (isWeekend(date) || date > now || status === "leave") continue;
    if (date === now && !status) continue;

    const key = date.slice(0, 7);
    months[key] = months[key] || { present: 0, days: 0 };
    months[key].days++;
    if (status === "present") months[key].present++;
  }

  res.json({
    start: intern.start_date,
    end: intern.end_date,
    progress: Math.round((done / total) * 100),
    months: Object.entries(months).map(([month, m]) => ({
      month,
      ...m,
      percent: Math.round((m.present / m.days) * 100),
    })),
  });
});

module.exports = router;