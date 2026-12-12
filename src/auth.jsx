import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx); // undefined = loading, null = signed out

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  return <Ctx.Provider value={user}>{children}</Ctx.Provider>;
}
