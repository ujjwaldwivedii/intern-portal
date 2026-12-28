const express = require("express");
const db = require("../db/connection");
const requireLogin = require("../middleware/auth");
const { isWeekend } = require("../utils/dates");

const router = express.Router();

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only" });
  next();
}
const adminOnly = [requireLogin, requireAdmin];

router.get("/admin/interns", adminOnly, (req, res) => {
  res.json(db.prepare("SELECT * FROM interns ORDER BY full_name").all());
});

router.get("/admin/interns/:id/records", adminOnly, (req, res) => {
  res.json(db.prepare(
    `SELECT a.work_date, a.status, a.check_in, a.check_out, a.marked_by, a.late_reason, w.summary
     FROM attendance a
     LEFT JOIN work_logs w ON w.intern_id = a.intern_id AND w.work_date = a.work_date
     WHERE a.intern_id = ? ORDER BY a.work_date DESC LIMIT 15`
  ).all(req.params.id));
});

router.get("/admin/leave", adminOnly, (req, res) => {
  res.json(db.prepare(
    `SELECT l.*, i.full_name FROM leave_requests l
     INNER JOIN interns i ON i.intern_id = l.intern_id
     WHERE l.status = 'pending' ORDER BY l.from_date`
  ).all());
});

router.post("/admin/leave/:id", adminOnly, (req, res) => {
  const { decision } = req.body || {};
  if (!["approved", "rejected"].includes(decision)) {
    return res.status(400).json({ error: "Choose approve or reject" });
  }

  const leave = db.prepare("SELECT * FROM leave_requests WHERE leave_id = ? AND status = 'pending'").get(req.params.id);
  if (!leave) return res.status(400).json({ error: "This request is not pending" });

  const save = db.transaction(() => {
    db.prepare("UPDATE leave_requests SET status = ?, decided_by = ?, decided_at = CURRENT_TIMESTAMP WHERE leave_id = ?")
      .run(decision, req.user.userId, leave.leave_id);
    if (decision !== "approved") return;

    const add = db.prepare(
      "INSERT OR IGNORE INTO attendance (intern_id, work_date, status, marked_by) VALUES (?, ?, 'leave', 'leave_approval')"
    );
    const d = new Date(leave.from_date);
    for (let date = leave.from_date; date <= leave.to_date; date = d.toISOString().slice(0, 10)) {
      if (!isWeekend(date)) add.run(leave.intern_id, date);
      d.setUTCDate(d.getUTCDate() + 1);
    }
  });
  save();

  res.json({ message: `Leave ${decision}` });
});

module.exports = router;