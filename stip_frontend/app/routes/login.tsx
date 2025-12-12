// Import Route type so we can type the meta function arguments
import type { Route } from "../+types/root";
import type { FormEvent } from "react";
// useState --> React hook for managing component state
import { useState } from "react";
import { useNavigate } from "react-router-dom";
// useAuth to store token globally
import { useAuth } from "~/auth/AuthContext";
import { USER_API_URL } from "~/config/api";

// Meta function for login page
export function meta({}: Route.MetaArgs) {
  return [
    { title: "STIP – Login" },
    {
      name: "description",
      content:
        "Log in to STIP to manage your favourite stops and delay alerts.",
    },
  ];
}

// Django endpoint
const LOGIN_URL = `${USER_API_URL}/login/`;

export default function LoginPage() {
  // handle state for username, password, error message and loading state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Initialize navigate and auth login function
  const navigate = useNavigate();
  const { login } = useAuth();

  // Handle form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    // Client-side validation
    if (!username || !password) {
      setError("Please enter both username and password.");
      return;
    }

    // set loading state
    setLoading(true);

    try {
        // Send request to backend as JSON
        const response = await fetch(LOGIN_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
        });

        // If no respone and error message is 401
        if (!response.ok) {
            const message = response.status === 401 ? "Invalid username or password." : "Login failed.";
            throw new Error(message);
        }

        // Parse JSON response from backend
        const data = await response.json();

        // Backend gives us these fields from CustomTokenObtainPairSerializer
        const isAdmin = Boolean(data.is_staff || data.is_superuser);


        // Save access token into AuthContext and localStorage
        login(data.access, isAdmin);
        // Redirect based on role successful login

        if (isAdmin) {
            navigate("/admin", { replace: true });
        } else {
            navigate("/user", { replace: true });
        }
        // Catch if something failed and show error
    } catch (err: any) {
        setError(err.message ?? "Login failed.");
    } finally {
        setLoading(false);
    }
  }

  return (
    <div>
      <h1>Log in</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>
            Username
            <input
              type="text"
              value={username}
              autoComplete="username"
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
            />
          </label>
        </div>
        <div>
          <label>
            Password
            <input
              type="password"
              value={password}
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </label>
        </div>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button type="submit" disabled={loading}>
            {loading ? "Logging in" : "Log in"}
        </button>
      </form>
    </div>
  );
}