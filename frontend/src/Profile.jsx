import { useEffect, useState } from "react";
import { api } from "./api";

export default function Profile() {
  const [profile, setProfile] = useState({});
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api("/profile").then(setProfile).catch((err) => setMessage(err.message));
  }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      const data = await api("/password", { current, next });
      setMessage(data.message);
      setCurrent("");
      setNext("");
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <section>
      <h2>My details</h2>
      <p>{profile.full_name} ({profile.employee_code})</p>
      <p>{profile.degree}, {profile.college}</p>
      <p>{profile.department}, mentor: {profile.mentor_name}</p>
      <p>Phone: {profile.phone}</p>

      <h2>Change password</h2>
      <form onSubmit={submit}>
        <input type="password" placeholder="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        <input type="password" placeholder="New password" value={next} onChange={(e) => setNext(e.target.value)} required />
        <button>Change password</button>
        <p>{message}</p>
      </form>
    </section>
  );
}