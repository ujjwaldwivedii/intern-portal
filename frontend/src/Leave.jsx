import { useEffect, useState } from "react";
import { api } from "./api";

const EMPTY = { type: "casual", from: "", to: "", reason: "" };

export default function Leave() {
  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState("");

  const load = () => api("/leave").then(setLeaves).catch((err) => setMessage(err.message));
  useEffect(() => { load(); }, []);

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function send(path, body) {
    try {
      const data = await api(path, body);
      setMessage(data.message);
      setForm(EMPTY);
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  function submit(e) {
    e.preventDefault();
    send("/leave", form);
  }

  return (
    <section>
      <h2>Apply for leave</h2>
      <form onSubmit={submit}>
        <select value={form.type} onChange={set("type")}>
          <option value="casual">Casual</option>
          <option value="sick">Sick</option>
          <option value="other">Other</option>
        </select>
        <label>From <input type="date" value={form.from} onChange={set("from")} required /></label>
        <label>To <input type="date" value={form.to} onChange={set("to")} required /></label>
        <input placeholder="Reason" value={form.reason} onChange={set("reason")} required />
        <button>Apply</button>
        <p>{message}</p>
      </form>

      <table>
        <thead>
          <tr><th>From</th><th>To</th><th>Type</th><th>Status</th><th></th></tr>
        </thead>
        <tbody>
          {leaves.map((l) => (
            <tr key={l.leave_id}>
              <td>{l.from_date}</td>
              <td>{l.to_date}</td>
              <td>{l.leave_type}</td>
              <td>{l.status}</td>
              <td>
                {l.status === "pending" && <button onClick={() => send(`/leave/${l.leave_id}/cancel`, {})}>Cancel</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}