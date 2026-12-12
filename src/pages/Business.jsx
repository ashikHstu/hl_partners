import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  addDoc, arrayUnion, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc,
} from "firebase/firestore";
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Check, Copy, Link2, Plus, Trash2 } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../auth";
import { calc, money } from "../lib";
import Modal from "../Modal";

const CATEGORIES = ["Operations", "Inventory", "Salaries", "Rent & utilities", "Marketing", "Transport", "Other"];
const TONES = ["#0f766e", "#b7791f", "#4f5fd0", "#b4456b", "#2f7d4f", "#7a5af8"];

function Entry({ kind, biz, code, user, onClose }) {
  const isIn = kind === "in";
  const [f, setF] = useState({
    partnerId: biz.partners[0].id, title: "", category: CATEGORIES[0], amount: "", note: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    if (!(+f.amount > 0)) return;
    setBusy(true);
    const base = {
      amount: +f.amount, date: f.date, note: f.note.trim(),
      createdBy: user.uid, createdByName: user.displayName || "Guest", createdAt: serverTimestamp(),
    };
    await addDoc(
      collection(db, "businesses", code, isIn ? "contributions" : "expenses"),
      isIn ? { ...base, partnerId: f.partnerId } : { ...base, category: f.category, title: f.title.trim() || f.category }
    );
    onClose();
  }

  return (
    <Modal title={isIn ? "Add contribution" : "Add cost"} onClose={onClose}>
      <form className="form" onSubmit={save}>
        {isIn ? (
          <label>Who contributed
            <select value={f.partnerId} onChange={set("partnerId")}>
              {biz.partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        ) : (
          <>
            <label>What was it for<input value={f.title} onChange={set("title")} placeholder="e.g. Shop rent for December" /></label>
            <label>Category
              <select value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
          </>
        )}
        <div className="two">
          <label>Amount<input required type="number" min="0" step="0.01" value={f.amount} onChange={set("amount")} placeholder="0.00" /></label>
          <label>Date<input required type="date" value={f.date} onChange={set("date")} /></label>
        </div>
        <label>Note (optional)<input value={f.note} onChange={set("note")} /></label>
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : isIn ? "Save contribution" : "Save cost"}</button>
      </form>
    </Modal>
  );
}

function Ledger({ title, rows, cur, sign, onDelete, label }) {
  return (
    <section className="panel">
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="muted small">Nothing recorded yet.</p> : (
        <ul className="ledger">
          {rows.map((r) => (
            <li key={r.id}>
              <div>
                <strong>{label(r)}</strong>
                <small>{r.date} · added by {r.createdByName}{r.note ? ` · ${r.note}` : ""}</small>
              </div>
              <span className={`amt ${sign > 0 ? "pos" : "neg"}`}>{sign > 0 ? "+" : "−"}{money(r.amount, cur)}</span>
              <button className="icon-btn" aria-label="Delete entry" onClick={() => onDelete(r.id)}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Business() {
  const code = useParams().code.toUpperCase();
  const user = useAuth();
  const [biz, setBiz] = useState(undefined);
  const [ins, setIns] = useState([]);
  const [outs, setOuts] = useState([]);
  const [modal, setModal] = useState(null);
  const [copied, setCopied] = useState("");
  const member = !!biz?.memberUids?.includes(user.uid);

  useEffect(
    () => onSnapshot(doc(db, "businesses", code), (s) => setBiz(s.exists() ? { id: s.id, ...s.data() } : null), () => setBiz(null)),
    [code]
  );

  useEffect(() => {
    if (!member) return;
    const watch = (name, set) =>
      onSnapshot(query(collection(db, "businesses", code, name), orderBy("date", "desc")), (s) =>
        set(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      );
    const a = watch("contributions", setIns);
    const b = watch("expenses", setOuts);
    return () => { a(); b(); };
  }, [member, code]);

  const data = useMemo(() => (biz ? calc(biz.partners, ins, outs) : null), [biz, ins, outs]);

  const copy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 1600);
  };

  if (biz === undefined) return <p className="muted">Loading…</p>;
  if (biz === null)
    return (
      <div className="empty">
        <h3>No business found for code {code}</h3>
        <p>Check the code with your partner and try again.</p>
        <Link className="btn dark" to="/">Back to businesses</Link>
      </div>
    );
  if (!member)
    return (
      <div className="empty">
        <h3>Join {biz.name}</h3>
        <p>You have been invited to this business with {biz.partners.length} partners.</p>
        <button className="btn primary" onClick={() => updateDoc(doc(db, "businesses", code), { memberUids: arrayUnion(user.uid) })}>
          Join business
        </button>
      </div>
    );

  const cur = biz.currency;
  const pname = (id) => biz.partners.find((p) => p.id === id)?.name || "Partner";
  const remove = (col) => (id) => confirm("Delete this entry?") && deleteDoc(doc(db, "businesses", code, col, id));

  return (
    <>
      <Link to="/" className="back"><ArrowLeft size={16} /> All businesses</Link>
      <section className="intro">
        <div>
          <h1>{biz.name}</h1>
          <p className="muted">{biz.partners.length} partners · amounts in {cur}</p>
        </div>
        <div className="share">
          <span className="code-chip big">{code}</span>
          <button className="btn ghost sm" onClick={() => copy("code", code)}>{copied === "code" ? <Check size={16} /> : <Copy size={16} />} Copy code</button>
          <button className="btn ghost sm" onClick={() => copy("link", `${location.origin}/b/${code}`)}>{copied === "link" ? <Check size={16} /> : <Link2 size={16} />} Copy invite link</button>
        </div>
      </section>

      <section className="hero">
        <div>
          <span className="hero-label">Current budget</span>
          <div className={`hero-num ${data.budget < 0 ? "bad" : ""}`}>{money(data.budget, cur)}</div>
          <div className="hero-sub">
            <span>Contributed <b>{money(data.totalIn, cur)}</b></span>
            <span>Combined cost <b>{money(data.totalCost, cur)}</b></span>
            <span>Cost per partner <b>{money(data.share, cur)}</b></span>
          </div>
        </div>
        <div className="actions">
          <button className="btn gold" onClick={() => setModal("in")}><ArrowDownToLine size={18} /> Add contribution</button>
          <button className="btn outline" onClick={() => setModal("out")}><ArrowUpFromLine size={18} /> Add cost</button>
        </div>
        <div className="split" aria-label="Share of contributions">
          {data.rows.map((r, i) => r.pct > 0 && <i key={r.id} style={{ width: r.pct + "%", background: TONES[i % 6] }} title={`${r.name} ${r.pct.toFixed(0)}%`} />)}
        </div>
      </section>

      <section className="partners">
        {data.rows.map((r, i) => (
          <article key={r.id} className="partner">
            <header>
              <span className="avatar" style={{ background: TONES[i % 6] }}>{r.name[0]?.toUpperCase()}</span>
              <div><strong>{r.name}</strong><small>{r.pct.toFixed(0)}% of all money put in</small></div>
            </header>
            <dl>
              <div><dt>Contributed</dt><dd>{money(r.contributed, cur)}</dd></div>
              <div><dt>Share of cost</dt><dd>{money(r.share, cur)}</dd></div>
            </dl>
            <footer className={r.remaining < 0 ? "bad" : "good"}>
              <span>{r.remaining < 0 ? "Still to add" : "Remaining"}</span>
              <b>{money(Math.abs(r.remaining), cur)}</b>
            </footer>
          </article>
        ))}
      </section>

      <div className="cols">
        <Ledger title="Contributions" rows={ins} cur={cur} sign={1} label={(r) => pname(r.partnerId)} onDelete={remove("contributions")} />
        <Ledger title="Costs" rows={outs} cur={cur} sign={-1} label={(r) => `${r.title} · ${r.category}`} onDelete={remove("expenses")} />
      </div>

      {modal && <Entry kind={modal} biz={biz} code={code} user={user} onClose={() => setModal(null)} />}
    </>
  );
}
