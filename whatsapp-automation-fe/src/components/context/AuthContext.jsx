import React, { createContext, useMemo, useState, useEffect } from "react";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");

  useEffect(() => {
    const t = localStorage.getItem("token") || "";
    const u = localStorage.getItem("user");
    setToken(t);
    setUser(u ? JSON.parse(u) : null);
  }, []);

  const login = (payload) => {
    // supports: {token, user} OR {data:{token,user}} already handled in component
    const t = payload?.token || "";
    const u = payload?.user || payload?.data?.user || null;

    if (t) localStorage.setItem("token", t);
    if (u) localStorage.setItem("user", JSON.stringify(u));

    setToken(t);
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("inbox:selectedBusinessId");
    localStorage.removeItem("inbox:selectedWaAccountId");
    setToken("");
    setUser(null);
  };

  const value = useMemo(() => ({ user, token, login, logout }), [user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
