// The ONLY place that decides where data lives. Pages talk to `store`, never to Firebase directly.
import * as local from "./local";
import * as remote from "./firebase";

export const store = import.meta.env.VITE_BACKEND === "firebase" ? remote : local;
