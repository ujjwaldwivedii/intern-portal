const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db/connection");
const requireLogin = require("../middleware/auth");

const router = express.Router();

router.get("/profile", requireLogin, (req, res) => {
  const profile = db.prepare(
    `SELECT full_name, employee_code, phone, college, degree, department, mentor_name
     FROM interns WHERE user_id = ?`
  ).get(req.user.userId);
  res.json(profile || {});
});

router.post("/password", requireLogin, (req, res) => {
  const { current, next } = req.body || {};
  const user = db.prepare("SELECT password_hash FROM users WHERE user_id = ?").get(req.user.userId);

  if (typeof current !== "string" || !bcrypt.compareSync(current, user.password_hash)) {
    return res.status(400).json({ error: "Current password is wrong" });
  }
  if (typeof next !== "string" || next.length < 8) {
    return res.status(400).json({ error: "New password needs at least 8 characters" });
  }

  db.prepare("UPDATE users SET password_hash = ? WHERE user_id = ?")
    .run(bcrypt.hashSync(next, 10), req.user.userId);
  res.json({ message: "Password changed" });
});

module.exports = router;