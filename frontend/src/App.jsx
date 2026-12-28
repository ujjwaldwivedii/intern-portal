import { useState } from "react";
import Login from "./Login";
import Attendance from "./Attendance";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(sessionStorage.getItem("token")));

  function logout() {
    sessionStorage.removeItem("token");
    setLoggedIn(false);
  }

  return (
    <main>
      {loggedIn ? <Attendance onLogout={logout} /> : <Login onLogin={() => setLoggedIn(true)} />}
    </main>
  );
}