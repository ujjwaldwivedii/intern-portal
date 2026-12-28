import { useEffect, useState } from "react";
import { api } from "./api";

function Bar({ label, percent, note }) {
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar">
        <div style={{ width: `${percent}%` }} />
      </div>
      <span>{note}</span>
    </div>
  );
}

export default function Graphs({ refresh }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api("/stats").then(setStats).catch(() => setStats(null));
  }, [refresh]);

  if (!stats) return null;

  return (
    <section>
      <h2>Internship progress</h2>
      <Bar label="Completed" percent={stats.progress} note={`${stats.progress}%`} />
      <p>{stats.start} to {stats.end}</p>

      <h2>Attendance by month</h2>
      {stats.months.map((m) => (
        <Bar key={m.month} label={m.month} percent={m.percent} note={`${m.percent}% (${m.present}/${m.days})`} />
      ))}
    </section>
  );
}