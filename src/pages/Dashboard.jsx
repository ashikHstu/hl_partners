import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { ChevronRight, KeyRound, Plus, Users } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../auth";
import { CURRENCIES, genCode } from "../lib";
import Modal from "../Modal";

export default function Dashboard() {
  const user = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState(null);
  const [creating, setCreating] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [partners, setPartners] = useState(["", "", ""]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const q = query(collection(db, "businesses"), where("memberUids", "array-contains", user.uid));
    return onSnapshot(q, (s) => setList(s.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => setErr(e.message));
  }, [user.uid]);

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      let code;
      do { code = genCode(); } while ((await getDoc(doc(db, "businesses", code))).exists());
      await setDoc(doc(db, "businesses", code), {
        name: name.trim(),
        currency,
        partners: partners.map((n, i) => ({ id: "p" + (i + 1), name: n.trim() || `Partner ${i + 1}` })),
        ownerUid: user.uid,
        memberUids: [user.uid],
        createdAt: serverTimestamp(),
      });
      nav(`/b/${code}`);
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  }

  const join = (e) => {
    e.preventDefault();
    if (joinCode.trim()) nav(`/b/${joinCode.trim().toUpperCase()}`);
  };

  return (
    <>
      <section className="intro">
        <div>
          <h1>Your businesses</h1>
          <p className="muted">Create a business, or enter a code a partner shared with you.</p>
        </div>
        <button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} /> New business</button>
      </section>

      <form className="join" onSubmit={join}>
        <KeyRound size={18} />
        <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Enter business code" maxLength={6} aria-label="Business code" />
        <button className="btn dark" type="submit">Join</button>
      </form>

      {err && <p className="err">{err}</p>}
      {list === null ? (
        <p className="muted">Loading…</p>
      ) : list.length === 0 ? (
        <div className="empty">
          <h3>No businesses yet</h3>
          <p>Create one and share its code with your partners, or join with a code.</p>
        </div>
      ) : (
        <div className="biz-list">
          {list.map((b) => (
            <button key={b.id} className="biz-row" onClick={() => nav(`/b/${b.id}`)}>
              <span className="biz-mark">{b.name[0]?.toUpperCase()}</span>
              <span className="biz-name">
                <strong>{b.name}</strong>
                <small><Users size={13} /> {b.partners.map((p) => p.name).join(", ")}</small>
              </span>
              <span className="code-chip">{b.id}</span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}

      {creating && (
        <Modal title="New business" onClose={() => setCreating(false)}>
          <form onSubmit={create} className="form">
            <label>Business name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunrise Traders" /></label>
            <label>Currency
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {Object.keys(CURRENCIES).map((c) => <option key={c} value={c}>{c} {CURRENCIES[c]}</option>)}
              </select>
            </label>
            {partners.map((p, i) => (
              <label key={i}>Partner {i + 1}
                <input value={p} onChange={(e) => setPartners(partners.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`Partner ${i + 1} name`} />
              </label>
            ))}
            {partners.length < 6 && (
              <button type="button" className="btn ghost sm" onClick={() => setPartners([...partners, ""])}><Plus size={16} /> Add another partner</button>
            )}
            {err && <p className="err">{err}</p>}
            <button className="btn primary" disabled={busy}>{busy ? "Creating…" : "Create business"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
