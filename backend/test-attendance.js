const db = require("./db/connection");
const { today, previousWorkingDay } = require("./utils/dates");
const URL = "http://localhost:4000/api";
const yesterday = previousWorkingDay(today());
const older = previousWorkingDay(yesterday);
const { intern_id } = db.prepare("SELECT intern_id FROM interns WHERE employee_code = 'INT-01'").get();
for (const table of ["attendance", "work_logs"]) {
  db.prepare(`DELETE FROM ${table} WHERE intern_id = ? AND work_date IN (?, ?)`).run(intern_id, today(), yesterday);
}
db.prepare("DELETE FROM attendance WHERE intern_id = ? AND marked_by = 'intern_late'").run(intern_id);

async function send(path, body, token) {
  const res = await fetch(URL + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

async function run() {
  const login = await send("/login", { email: "asha.rao@interns.test", password: "Intern@123" });
  const token = login.data.token;
  const work = { start: "15:00", end: "17:00", summary: "Built the attendance feature" };

  async function check(name, body) {
    const r = await send("/attendance", body, token);
    console.log(`${name}: ${r.status} ${r.data.error || "saved, hours = " + r.data.hours}`);
  }

  await check("1. Wrong time", { ...work, start: "10:00" });
  await check("2. Today", work);
  await check("3. Today again", work);
  await check("4. Missed, no reason", { ...work, date: yesterday });
  await check("5. Missed, with reason", { ...work, date: yesterday, reason: "Forgot to mark" });
  await check("6. Older day", { ...work, date: older, reason: "Forgot to mark" });
}

run();