// Import React and hooks
import React from "react";
import { createContext, useContext, useEffect, useState } from "react";

// Typescript type constructor for AuthContextType
type AuthContextType = {
    token: string | null;
    isAdmin: boolean;
    login: (accessToken: string, isAdmin: boolean) => void; // set token after login
    logout: () => void; // set token after logout
    isLoggedIn: boolean;
    isHydrated: boolean;
}

// Initialize context object (starts as undefined)
const AuthContext = createContext<AuthContextType | undefined>(undefined);

`
Global Auth store function:
On browser render, loads any saved toke from localStorage.
When a token changes it writes/removes it from localStorage
Provides authentication state to all children it wraps
`
export function AuthProvider({ children }: { children: React.ReactNode }) {

    const [token, setToken] = useState<string | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isHydrated, setIsHydrated] = useState(false);

    // Effect runs only in the browser after mounting
    useEffect(() => {
        // Load previous saved token
        const storedToken = localStorage.getItem("access_token");
        const storedAdmin = localStorage.getItem("is_admin");

        if (storedToken) {
            setToken(storedToken);
        }
        if (storedAdmin === "true") {
            setIsAdmin(true);
        }
        setIsHydrated(true);
    }, []); // Empty dependency array => run once on mount

    // Stores access token in state after login
    const login = (accessToken: string, isAdminFlag: boolean) => {
        setToken(accessToken);
        setIsAdmin(isAdminFlag);
    };

    // Removes access token and updates state after logout
    const logout = () => {
        setToken(null);
        setIsAdmin(false);
    };

    // Effect to keep localStorage in sync with state
    // Runs whenever token or hydration status changes
    useEffect(() => {
        if (!isHydrated) {
            return;
        }

        if (token) {
            localStorage.setItem("access_token", token);
            localStorage.setItem("is_admin", String(isAdmin));
        } else {
            localStorage.removeItem("access_token");
            localStorage.removeItem("is_admin");
        }
    }, [token, isAdmin, isHydrated]);

    // The value that will be shared with children
    const value: AuthContextType = {
        token, // current token
        isAdmin, // admin status
        login, // function to set token
        logout, // function to remove token
        isLoggedIn: !!token, // convert token to boolean
        isHydrated,
    };

    // Return value to all nested components
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook to read the auth context from other components
export function useAuth() {
    // Get value and return
    const context = useContext(AuthContext);
    return context;
}