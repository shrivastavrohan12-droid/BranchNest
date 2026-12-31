import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./auth/useAuth";

function readValidSession() {
  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");
  if (!token || !userId) {
    return null;
  }

  try {
    const payloadSegment = token.split(".")[1];
    if (!payloadSegment) throw new Error("Invalid token");
    const base64 = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (payload.exp && payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new Error("Expired token");
    }
    return userId;
  } catch {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    return null;
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => readValidSession());

  const login = useCallback((token, userId) => {
    localStorage.setItem("token", token);
    localStorage.setItem("userId", userId);
    setCurrentUser(userId);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    setCurrentUser(null);
  }, []);

  useEffect(() => {
    const syncAuth = () => setCurrentUser(readValidSession());
    window.addEventListener("auth:logout", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("auth:logout", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  const value = useMemo(
    () => ({
      currentUser,
      setCurrentUser,
      isAuthenticated: Boolean(currentUser),
      login,
      logout,
    }),
    [currentUser, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
