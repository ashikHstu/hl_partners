import { useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { signInAnonymously, signInWithPopup, signOut } from "firebase/auth";
import { BookOpenCheck, LogOut } from "lucide-react";
import { auth, google } from "./firebase";
import { useAuth } from "./auth";
import Dashboard from "./pages/Dashboard";
import Business from "./pages/Business";

function Login() {
  const [err, setErr] = useState("");
  const go = (fn) => fn().catch((e) => setErr(e.message));
  return (
    <div className="login">
      <div className="login-card">
        <div className="logo"><BookOpenCheck size={26} /></div>
        <h1>Partner Ledger</h1>
        <p>Keep shared business money clear: what each partner put in, what the business spent, and what is left for everyone.</p>
        <button className="btn primary" onClick={() => go(() => signInWithPopup(auth, google))}>Continue with Google</button>
        <button className="btn ghost" onClick={() => go(() => signInAnonymously(auth))}>Continue as guest</button>
        <small>Guest access stays on this browser only. Use Google to open your businesses on any device.</small>
        {err && <p className="err">{err}</p>}
      </div>
    </div>
  );
}

export default function App() {
  const user = useAuth();
  if (user === undefined) return <div className="center muted">Loading…</div>;
  if (!user) return <Login />;
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand"><BookOpenCheck size={20} /> Partner Ledger</Link>
        <div className="who">
          <span>{user.displayName || "Guest"}</span>
          <button className="icon-btn" onClick={() => signOut(auth)} aria-label="Sign out"><LogOut size={18} /></button>
        </div>
      </header>
      <main className="page">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/b/:code" element={<Business />} />
        </Routes>
      </main>
    </>
  );
}
