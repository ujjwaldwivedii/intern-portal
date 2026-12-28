import { useEffect, useState } from "react";
import { api } from "./api";
import NewIntern from "./NewIntern";
export default function Admin({ onLogout }) {
    const [leaves, setLeaves] = useState([]);
    const [interns, setInterns] = useState([]);
    const [selected, setSelected] = useState(null);
    const [records, setRecords] = useState([]);
    const [message, setMessage] = useState("");

    const loadLeaves = () => api("/admin/leave").then(setLeaves).catch(onLogout);

    useEffect(() => {
        loadLeaves();
        api("/admin/interns").then(setInterns).catch(onLogout);
    }, []);

    async function decide(id, decision) {
        try {
            const data = await api(`/admin/leave/${id}`, { decision });
            setMessage(data.message);
            setSelected(null);
            loadLeaves();
        } catch (err) {
            setMessage(err.message);
        }
    }

    async function show(intern) {
        try {
            setRecords(await api(`/admin/interns/${intern.intern_id}/records`));
            setSelected(intern);
        } catch (err) {
            setMessage(err.message);
        }
    }

    return (
        <>
            <h1>Admin</h1>
            <button onClick={onLogout}>Log out</button>
            <NewIntern onAdded={() => api("/admin/interns").then(setInterns)} />
            <h2>Pending leave</h2>
            <p>{message}</p>
            {leaves.length === 0 && <p>No pending requests</p>}
            {leaves.map((l) => (
                <div key={l.leave_id}>
                    <p>{l.full_name}: {l.from_date} to {l.to_date} ({l.leave_type}) - {l.reason}</p>
                    <button onClick={() => decide(l.leave_id, "approved")}>Approve</button>{" "}
                    <button onClick={() => decide(l.leave_id, "rejected")}>Reject</button>
                </div>
            ))}

            <h2>Interns</h2>
            {interns.map((i) => (
                <p key={i.intern_id}>
                    <button onClick={() => show(i)}>{i.full_name}</button> {i.employee_code}, {i.department}, {i.start_date} to {i.end_date}
                </p>
            ))}

            {selected && (
                <>
                    <h2>{selected.full_name}</h2>
                    <table>
                        <thead>
                            <tr><th>Date</th><th>Status</th><th>Time</th><th>Work update</th></tr>
                        </thead>
                        <tbody>
                            {records.map((r) => (
                                <tr key={r.work_date}>
                                    <td>{r.work_date}</td>
                                    <td>{r.status}{r.marked_by === "intern_late" ? ` (late: ${r.late_reason})` : ""}</td>
                                    <td>{r.check_in ? `${r.check_in}-${r.check_out}` : "-"}</td>
                                    <td>{r.summary || "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            )}
        </>
    );
}