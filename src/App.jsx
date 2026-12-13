import { useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { BookOpenCheck, LogOut } from "lucide-react";
import { store } from "./data";
import { useAuth } from "./auth";
import Dashboard from "./pages/Dashboard";
import Business from "./pages/Business";

function Login() {
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const go = (fn) => fn().catch((e) => setErr(e.message));
  const isLocal = store.mode === "local";
  return (
    <div className="login">
      <div className="login-card">
        <div className="logo"><BookOpenCheck size={26} /></div>
        <h1>Partner Ledger</h1>
        <p>Keep shared business money clear: what each partner put in, what the business spent, and what is left for everyone.</p>
        {isLocal ? (
          <form className="form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) store.signInName(name); }}>
            <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahim" autoFocus /></label>
            <button className="btn primary">Continue</button>
            <small>Local mode: data stays in this browser. Sign in with a different name to test joining a shared business.</small>
          </form>
        ) : (
          <>
            <button className="btn primary" onClick={() => go(store.signInGoogle)}>Continue with Google</button>
            <button className="btn ghost" onClick={() => go(store.signInGuest)}>Continue as guest</button>
            <small>Guest access stays on this browser only. Use Google to open your businesses on any device.</small>
          </>
        )}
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
          {store.mode === "local" && <span className="code-chip">Local mode</span>}
          <span>{user.displayName || "Guest"}</span>
          <button className="icon-btn" onClick={() => store.signOut()} aria-label="Sign out"><LogOut size={18} /></button>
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
