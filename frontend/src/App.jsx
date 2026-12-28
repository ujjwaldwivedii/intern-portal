import { useState } from "react";
import Login from "./Login";
import Attendance from "./Attendance";
import Leave from "./Leave";
import Admin from "./Admin";
import Profile from "./Profile";
export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(sessionStorage.getItem("token")));

  function logout() {
    sessionStorage.removeItem("token");
    setLoggedIn(false);
  }

  const isAdmin = sessionStorage.getItem("role") === "admin";

  return (
    <main>
            <img src="/noqs-logo.jpeg" alt="NoQs logo" className="logo" />
      {!loggedIn ? (
        <Login onLogin={() => setLoggedIn(true)} />
      ) : isAdmin ? (
        <Admin onLogout={logout} />
      ) : (
        <>
          <Attendance onLogout={logout} />
          <Leave />
          <Profile />
        </>
      )}
    </main>
  );
}