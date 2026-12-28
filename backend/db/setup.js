const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const db = require("./connection");

// DEMO passwords only. Real interns get their own temporary passwords from the admin.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123";
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "Intern@123";

db.exec(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));

const fmt = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const pad = (n) => String(n).padStart(2, "0");
const toHM = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

let seed = 42; // fixed seed, so the demo data is the same every time
const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

const WINDOW_START = 14 * 60; // 14:00
const WINDOW_END = 19 * 60;   // 19:00
const DURATIONS = [30, 60, 90, 120, 180, 240, 300]; // minutes, like 3-3:30, 3-5, 4-6

const TASKS = [
  "Built the login page and form validation",
  "Wrote unit tests for the billing module",
  "Fixed responsive layout issues on mobile",
  "Designed the database tables and indexes",
  "Reviewed pull requests and updated documentation",
  "Added API endpoints with input validation",
  "Debugged a caching issue in the menu service",
];

const insUser = db.prepare("INSERT INTO users (email, password_hash, role, must_change_password) VALUES (?, ?, ?, ?)");
const insIntern = db.prepare(
  `INSERT INTO interns (user_id, employee_code, full_name, phone, college, degree, department, mentor_name, start_date, end_date)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
const insAtt = db.prepare(
  "INSERT INTO attendance (intern_id, work_date, status, check_in, check_out, marked_by, late_reason) VALUES (?, ?, ?, ?, ?, ?, ?)"
);
const insLog = db.prepare(
  "INSERT INTO work_logs (intern_id, work_date, summary, hours_worked, blockers) VALUES (?, ?, ?, ?, ?)"
);
const insLeave = db.prepare(
  `INSERT INTO leave_requests (intern_id, leave_type, from_date, to_date, reason, status, admin_note, decided_by, decided_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
);

const demoInterns = [
  { email: "asha.rao@interns.test", name: "Asha Rao", phone: "9000000001", college: "IIIT Guwahati", degree: "B.Tech CSE", dept: "Engineering", mentor: "Rohan Mehta", startOffset: -45, length: 90 },
  { email: "ravi.kumar@interns.test", name: "Ravi Kumar", phone: "9000000002", college: "NIT Silchar", degree: "B.Tech IT", dept: "Engineering", mentor: "Rohan Mehta", startOffset: -20, length: 60 },
  { email: "meera.shah@interns.test", name: "Meera Shah", phone: "9000000003", college: "XIME Bangalore", degree: "PGDM", dept: "Finance", mentor: "Neha Joshi", startOffset: -70, length: 90 },
];

const seedAll = db.transaction(() => {
  const adminId = Number(insUser.run("admin@noqs.test", bcrypt.hashSync(ADMIN_PASSWORD, 10), "admin", 0).lastInsertRowid);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  demoInterns.forEach((p, i) => {
    const userId = Number(insUser.run(p.email, bcrypt.hashSync(DEMO_PASSWORD, 10), "intern", 0).lastInsertRowid);
    const start = addDays(today, p.startOffset);
    const end = addDays(start, p.length);
    const internId = Number(
      insIntern.run(userId, `INT-${pad(i + 1)}`, p.name, p.phone, p.college, p.degree, p.dept, p.mentor, fmt(start), fmt(end)).lastInsertRowid
    );

    let lateMarked = 0;
    // Past working days only (Mon-Fri). Today stays empty so it can be marked live.
    for (let d = new Date(start); d < today && d <= end; d = addDays(d, 1)) {
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      const r = rand();
      let status = r < 0.88 ? "present" : r < 0.95 ? "leave" : "absent";
      let markedBy = "intern", lateReason = null;

      if (status === "absent" && lateMarked < 1) { // show one late-marked day per intern
        status = "present"; markedBy = "intern_late"; lateReason = "Forgot to mark; was in a team meeting"; lateMarked++;
      }

      if (status === "leave") {
        insAtt.run(internId, fmt(d), "leave", null, null, "leave_approval", null);
        insLeave.run(internId, rand() < 0.5 ? "casual" : "sick", fmt(d), fmt(d), "Personal work", "approved", null, adminId, fmt(d));
      } else if (status === "absent") {
        insAtt.run(internId, fmt(d), "absent", null, null, "intern", null);
      } else {
        // flexible hours: any start in the window (every 15 min), any duration that still fits
        const startMin = WINDOW_START + 15 * Math.floor(rand() * 17); // 14:00 to 18:00
        const options = DURATIONS.filter((m) => startMin + m <= WINDOW_END);
        const duration = options[Math.floor(rand() * options.length)];
        insAtt.run(internId, fmt(d), "present", toHM(startMin), toHM(startMin + duration), markedBy, lateReason);
        insLog.run(internId, fmt(d), TASKS[Math.floor(rand() * TASKS.length)], Math.round((duration / 60) * 100) / 100, rand() < 0.15 ? "Waiting on a code review" : null);
      }
    }

    // A pending and a rejected leave request, so every state has an example
    if (i === 0) insLeave.run(internId, "casual", fmt(addDays(today, 7)), fmt(addDays(today, 8)), "Family function", "pending", null, null, null);
    if (i === 1) insLeave.run(internId, "other", fmt(addDays(today, 5)), fmt(addDays(today, 5)), "College exam registration", "rejected", "Please reschedule: release week", adminId, fmt(today));
  });
});
seedAll();

const q = (sql) => db.prepare(sql).get().n;
console.log("Intern portal database ready:");
console.log("  users          :", q("SELECT COUNT(*) AS n FROM users"));
console.log("  interns        :", q("SELECT COUNT(*) AS n FROM interns"));
console.log("  attendance     :", q("SELECT COUNT(*) AS n FROM attendance"));
console.log("  work_logs      :", q("SELECT COUNT(*) AS n FROM work_logs"));
console.log("  leave_requests :", q("SELECT COUNT(*) AS n FROM leave_requests"));
console.log("\nDemo logins (demo only, never use these for real people):");
console.log("  admin  : admin@noqs.test /", ADMIN_PASSWORD);
demoInterns.forEach((p) => console.log("  intern :", p.email, "/", DEMO_PASSWORD));

db.close();