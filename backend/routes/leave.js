const express = require("express");
const db = require("../db/connection");
const requireLogin = require("../middleware/auth");
const { today } = require("../utils/dates");

const router = express.Router();

function findIntern(req) {
  return db.prepare("SELECT * FROM interns WHERE user_id = ?").get(req.user.userId);
}

router.get("/leave", requireLogin, (req, res) => {
  const intern = findIntern(req);
  if (!intern) return res.status(403).json({ error: "Only interns can apply for leave" });
  res.json(db.prepare("SELECT * FROM leave_requests WHERE intern_id = ? ORDER BY from_date DESC").all(intern.intern_id));
});

router.post("/leave", requireLogin, (req, res) => {
  const fail = (message) => res.status(400).json({ error: message });
  const intern = findIntern(req);
  if (!intern) return res.status(403).json({ error: "Only interns can apply for leave" });

  const { type, from, to, reason } = req.body || {};
  const isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

  if (!["casual", "sick", "other"].includes(type)) return fail("Choose a leave type");
  if (!isDate(from) || !isDate(to) || to < from) return fail("Choose valid dates");
  if (from < today()) return fail("Leave cannot start in the past");
  if (from < intern.start_date || to > intern.end_date) return fail("Dates are outside your internship");
  if (typeof reason !== "string" || reason.trim().length < 5) return fail("Reason needs at least 5 characters");

  const id = intern.intern_id;
  const overlap = db.prepare(
    "SELECT 1 FROM leave_requests WHERE intern_id = ? AND status IN ('pending', 'approved') AND from_date <= ? AND to_date >= ?"
  ).get(id, to, from);
  if (overlap) return fail("You already have leave for these dates");

  const marked = db.prepare("SELECT 1 FROM attendance WHERE intern_id = ? AND work_date BETWEEN ? AND ?").get(id, from, to);
  if (marked) return fail("Attendance is already marked for one of these days");

  db.prepare("INSERT INTO leave_requests (intern_id, leave_type, from_date, to_date, reason) VALUES (?, ?, ?, ?, ?)")
    .run(id, type, from, to, reason.trim());
  res.status(201).json({ message: "Leave applied" });
});

router.post("/leave/:id/cancel", requireLogin, (req, res) => {
  const intern = findIntern(req);
  if (!intern) return res.status(403).json({ error: "Only interns can cancel leave" });

  const result = db.prepare(
    "UPDATE leave_requests SET status = 'cancelled' WHERE leave_id = ? AND intern_id = ? AND status = 'pending'"
  ).run(req.params.id, intern.intern_id);

  if (!result.changes) return res.status(400).json({ error: "Only your pending leave can be cancelled" });
  res.json({ message: "Leave cancelled" });
});

module.exports = router;