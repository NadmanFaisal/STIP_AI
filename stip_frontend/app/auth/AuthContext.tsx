// Import React and hooks
import React from "react";
import { createContext, useContext, useEffect, useState } from "react";

// Typescript type constructor for AuthContextType
type AuthContextType = {
    token: string | null;
    login: (accessToken: string) => void; // set token after login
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
    const [isHydrated, setIsHydrated] = useState(false);

    // Effect runs only in the browser after mounting
    useEffect(() => {
        // Load previous saved token
        const stored = localStorage.getItem("access_token");
        if (stored) setToken(stored);
        setIsHydrated(true);
    }, []); // Empty dependency array => run once on mount

    // Stores access token in state after login
    const login = (accessToken: string) => {
        setToken(accessToken);
    };

    // Removes access token and updates state after logout
    const logout = () => {
        setToken(null);
    };

    // Effect to keep localStorage in sync with state
    // Runs whenever token or hydration status changes
    useEffect(() => {
        if (!isHydrated) {
            return;
        }

        if (token) {
            localStorage.setItem("access_token", token);
        } else {
            localStorage.removeItem("access_token");
        }
    }, [token, isHydrated]);

    // The value that will be shared with children
    const value: AuthContextType = {
        token, // current token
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