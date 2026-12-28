import { useState } from "react";
import { api } from "./api";

export default function Login({ onLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    async function submit(e) {
        e.preventDefault();
        try {
            const data = await api("/login", { email, password });
            sessionStorage.setItem("token", data.token);
            sessionStorage.setItem("role", data.role);
            onLogin();
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <form onSubmit={submit}>
            <h1>Intern Portal</h1>
            <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button>Log in</button>
            <p>{error}</p>
        </form>
    );
}