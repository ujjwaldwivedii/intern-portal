import { useState } from "react";
import Login from "./Login";
import Attendance from "./Attendance";
import Leave from "./Leave";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(sessionStorage.getItem("token")));

  function logout() {
    sessionStorage.removeItem("token");
    setLoggedIn(false);
  }

  return (
    <main>
      {loggedIn ? (
        <>
          <Attendance onLogout={logout} />
          <Leave />
        </>
      ) : (
        <Login onLogin={() => setLoggedIn(true)} />
      )}
    </main>
  );
}