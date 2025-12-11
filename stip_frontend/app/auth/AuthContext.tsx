import { createContext, useContext, useState, useEffect } from "react";

interface AuthContextType {
  token: string | null;
  isAdmin: boolean;
  isHydrated: boolean;
  login: (token: string, isAdmin: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load token on app startup
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedAdmin = localStorage.getItem("isAdmin");

    if (storedToken) setToken(storedToken);
    if (storedAdmin) setIsAdmin(storedAdmin === "true");

    setIsHydrated(true);
  }, []);

  // Login function — THIS MUST update React state
  function login(jwt: string, admin: boolean) {
    localStorage.setItem("token", jwt);
    localStorage.setItem("isAdmin", String(admin));

    setToken(jwt);      // <-- CRITICAL
    setIsAdmin(admin);  // <-- CRITICAL
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("isAdmin");
    setToken(null);
    setIsAdmin(false);
  }

  return (
    <AuthContext.Provider value={{ token, isAdmin, isHydrated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
