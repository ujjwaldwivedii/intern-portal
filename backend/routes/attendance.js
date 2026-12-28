const express = require("express");
const db = require("../db/connection");
const requireLogin = require("../middleware/auth");
const { today, previousWorkingDay, isWeekend } = require("../utils/dates");

const router = express.Router();
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

router.post("/attendance", requireLogin, (req, res) => {
  const fail = (message) => res.status(400).json({ error: message });
  const { date = today(), start, end, summary, blockers, reason } = req.body || {};

  const intern = db.prepare("SELECT * FROM interns WHERE user_id = ?").get(req.user.userId);
  if (!intern) return res.status(403).json({ error: "Only interns can mark attendance" });

  const late = date !== today();
  if (isWeekend(today())) return fail("Attendance cannot be marked on weekends");
  if (late && date !== previousWorkingDay(today())) return fail("You can only mark today or the previous working day");
  if (date < intern.start_date || date > intern.end_date) return fail("Date is outside your internship");

  if (!TIME.test(start) || !TIME.test(end) || start < "14:00" || end > "19:00" || end <= start) {
    return fail("Time must be between 14:00 and 19:00, and end must be after start");
  }
  if (typeof summary !== "string" || summary.trim().length < 10) {
    return fail("Work summary needs at least 10 characters");
  }
  if (late && (typeof reason !== "string" || reason.trim().length < 5)) {
    return fail("Give a reason for marking late (at least 5 characters)");
  }

  const id = intern.intern_id;
  if (db.prepare("SELECT 1 FROM attendance WHERE intern_id = ? AND work_date = ?").get(id, date)) {
    return fail("This day is already marked");
  }

  if (late) {
    const used = db.prepare(
      "SELECT COUNT(*) AS n FROM attendance WHERE intern_id = ? AND marked_by = 'intern_late' AND created_at >= datetime('now', '-30 days')"
    ).get(id).n;
    if (used >= 3) return fail("You have used all 3 late marks in the last 30 days");
  }

  const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const hours = Math.round(((minutes(end) - minutes(start)) / 60) * 100) / 100;

  const save = db.transaction(() => {
    db.prepare(
      "INSERT INTO attendance (intern_id, work_date, status, check_in, check_out, marked_by, late_reason) VALUES (?, ?, 'present', ?, ?, ?, ?)"
    ).run(id, date, start, end, late ? "intern_late" : "intern", late ? reason.trim() : null);
    db.prepare(
      "INSERT INTO work_logs (intern_id, work_date, summary, hours_worked, blockers) VALUES (?, ?, ?, ?, ?)"
    ).run(id, date, summary.trim(), hours, blockers || null);
  });
  save();

  res.status(201).json({ date, hours, late });
});
router.get("/attendance", requireLogin, (req, res) => {
  const records = db.prepare(
    `SELECT a.work_date, a.check_in, a.check_out, a.status, a.marked_by
     FROM attendance a INNER JOIN interns i ON i.intern_id = a.intern_id
     WHERE i.user_id = ? ORDER BY a.work_date DESC LIMIT 10`
  ).all(req.user.userId);
  res.json({ today: today(), previous: previousWorkingDay(today()), records });
});
module.exports = router;