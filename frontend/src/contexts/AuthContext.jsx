import { createContext, useContext, useEffect, useMemo, useState } from "react";

const TOKEN_KEY = "unineeds_token";
const USER_KEY = "unineeds_user";

const AuthContext = createContext(null);

function readStoredUser() {
  const storedUser = localStorage.getItem(USER_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    const parsedUser = JSON.parse(storedUser);
    const role = (parsedUser.role || parsedUser.user_role || parsedUser.type || "").toLowerCase();

    if (!["buyer", "seller", "admin"].includes(role)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }

    return {
      ...parsedUser,
      role,
    };
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);

  const signIn = ({ token: nextToken, user: nextUser }) => {
    const normalizedUser = {
      ...nextUser,
      role: (nextUser.role || nextUser.user_role || nextUser.type || "").toLowerCase(),
    };

    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(normalizedUser));
    setToken(nextToken);
    setUser(normalizedUser);
  };

  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    window.addEventListener("unineeds:unauthorized", signOut);
    return () => window.removeEventListener("unineeds:unauthorized", signOut);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      role: (user?.role || user?.user_role || user?.type || "").toLowerCase() || null,
      signIn,
      signOut,
    }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
