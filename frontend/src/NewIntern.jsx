import { useState } from "react";
import { api } from "./api";

const FIELDS = [
  ["full_name", "Full name", "text", true],
  ["email", "Email", "email", true],
  ["password", "Temporary password (8+ characters)", "password", true],
    ["employee_code", "Token Number", "text", true],
  ["department", "Department", "text", true],
  ["mentor_name", "Mentor", "text"],
  ["phone", "Phone", "tel"],
  ["college", "College", "text"],
  ["degree", "Degree", "text"],
  ["start_date", "Start date", "date", true],
  ["end_date", "End date", "date", true],
];

export default function NewIntern({ onAdded }) {
  const [form, setForm] = useState({});
  const [message, setMessage] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      const data = await api("/admin/interns", form);
      setMessage(data.message);
      setForm({});
      onAdded();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <>
      <h2>Add new intern</h2>
      <form onSubmit={submit}>
        {FIELDS.map(([name, label, type, required]) => (
          <label key={name}>
            {label}{" "}
            <input type={type} required={required} value={form[name] || ""}
              onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
          </label>
        ))}
        <button>Add intern</button>
        <p>{message}</p>
      </form>
    </>
  );
}