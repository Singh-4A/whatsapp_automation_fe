import React, { createContext, useMemo, useState } from "react";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");

  const login = (payload) => {
    // {token, user, ...} ya {data: {token, user, ...}} dono chalega
    const data = payload?.user ? payload : payload?.data || {};
    const t = data.token || "";
    const u = data.user || null;

    if (t) localStorage.setItem("token", t);
    if (u) localStorage.setItem("user", JSON.stringify(u));

    // InboxPage agent ke businesses yahin se padhta hai
    localStorage.setItem(
      "auth",
      JSON.stringify({
        user: u,
        permissions: data.permissions || [],
        businesses: data.businesses || [],
      })
    );

    setToken(t);
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("auth");
    localStorage.removeItem("inbox:selectedBusinessId");
    localStorage.removeItem("inbox:selectedWaAccountId");
    setToken("");
    setUser(null);
  };

  const value = useMemo(() => ({ user, token, login, logout }), [user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}