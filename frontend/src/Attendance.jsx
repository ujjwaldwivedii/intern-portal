import { useEffect, useState } from "react";
import { api } from "./api";
import Graphs from "./Graphs";
const EMPTY = { start: "14:00", end: "19:00", summary: "", reason: "" };

export default function Attendance({ onLogout }) {
  const [info, setInfo] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [missed, setMissed] = useState(false);
  const [message, setMessage] = useState("");

  const load = () => api("/attendance").then(setInfo).catch(onLogout);
  useEffect(() => { load(); }, []);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      await api("/attendance", { ...form, date: missed ? info.previous : info.today });
      setMessage("Attendance saved");
      setForm(EMPTY);
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (!info) return <p>Loading...</p>;

  return (
    <>
      <h1>My Attendance</h1>
      <button onClick={onLogout}>Log out</button>

      <form onSubmit={submit}>
        <label>
          <input type="checkbox" checked={missed} onChange={(e) => setMissed(e.target.checked)} />
          I forgot to mark {info.previous}
        </label>
        <p>Marking for: {missed ? info.previous : info.today}</p>
        <label>Start <input type="time" min="14:00" max="19:00" value={form.start} onChange={set("start")} required /></label>
        <label>End <input type="time" min="14:00" max="19:00" value={form.end} onChange={set("end")} required /></label>
        <textarea placeholder="What did you work on?" value={form.summary} onChange={set("summary")} required />
        {missed && <input placeholder="Why was it not marked?" value={form.reason} onChange={set("reason")} required />}
        <button>Mark attendance</button>
        <p>{message}</p>
      </form>
      <Graphs refresh={info} />

      <h2>Recent days</h2>
      <table>
        <thead>
          <tr><th>Date</th><th>Start</th><th>End</th><th>Status</th></tr>
        </thead>
        <tbody>
          {info.records.map((r) => (
            <tr key={r.work_date}>
              <td>{r.work_date}</td>
              <td>{r.check_in || "-"}</td>
              <td>{r.check_out || "-"}</td>
              <td>{r.status}{r.marked_by === "intern_late" ? " (late marked)" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}