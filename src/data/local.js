// Local backend: everything lives in this browser's localStorage. No account, no server.
import { genCode } from "../lib";

export const mode = "local";
const DB = "pl:db", USER = "pl:user";
const dbListeners = new Set(), authListeners = new Set();

const read = () => JSON.parse(localStorage.getItem(DB) || '{"businesses":{}}');
const write = (d) => { localStorage.setItem(DB, JSON.stringify(d)); dbListeners.forEach((f) => f()); };
const currentUser = () => JSON.parse(localStorage.getItem(USER) || "null");
const meta = ({ contributions, expenses, ...b }) => b;

// keep several tabs in sync
window.addEventListener("storage", (e) => {
  if (e.key === DB) dbListeners.forEach((f) => f());
  if (e.key === USER) authListeners.forEach((f) => f());
});
const watch = (fn) => { dbListeners.add(fn); fn(); return () => dbListeners.delete(fn); };

// ---- auth: just a display name (use different names to test sharing) ----
export const onAuth = (cb) => {
  const fn = () => cb(currentUser());
  authListeners.add(fn); fn();
  return () => authListeners.delete(fn);
};
export const signInName = async (name) => {
  const n = name.trim();
  localStorage.setItem(USER, JSON.stringify({ uid: "local-" + n.toLowerCase().replace(/\s+/g, "-"), displayName: n }));
  authListeners.forEach((f) => f());
};
export const signOut = async () => { localStorage.removeItem(USER); authListeners.forEach((f) => f()); };

// ---- businesses ----
export const watchMyBusinesses = (uid, cb) =>
  watch(() => cb(Object.values(read().businesses).filter((b) => b.memberUids.includes(uid)).map(meta)));

export const watchBusiness = (code, cb) =>
  watch(() => { const b = read().businesses[code]; cb(b ? meta(b) : null); });

export async function createBusiness(user, data) {
  const d = read();
  let code;
  do { code = genCode(); } while (d.businesses[code]);
  d.businesses[code] = { ...data, id: code, ownerUid: user.uid, memberUids: [user.uid], createdAt: Date.now(), contributions: [], expenses: [] };
  write(d);
  return code;
}

export async function joinBusiness(code, uid) {
  const d = read();
  if (!d.businesses[code].memberUids.includes(uid)) d.businesses[code].memberUids.push(uid);
  write(d);
}

// ---- entries: kind = "contributions" | "expenses" ----
export const watchEntries = (code, kind, cb) =>
  watch(() => {
    const list = read().businesses[code]?.[kind] || [];
    cb([...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt));
  });

export async function addEntry(code, kind, data, user) {
  const d = read();
  d.businesses[code][kind].push({
    ...data, id: crypto.randomUUID(), createdBy: user.uid, createdByName: user.displayName || "Guest", createdAt: Date.now(),
  });
  write(d);
}

export async function deleteEntry(code, kind, id) {
  const d = read();
  d.businesses[code][kind] = d.businesses[code][kind].filter((x) => x.id !== id);
  write(d);
}
