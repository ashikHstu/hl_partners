import { createContext, useContext, useEffect, useState } from "react";
import { store } from "./data";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx); // undefined = loading, null = signed out

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  useEffect(() => store.onAuth(setUser), []);
  return <Ctx.Provider value={user}>{children}</Ctx.Provider>;
}
