// Import Route type so we can type the meta function arguments
import type { Route } from "../+types/root";
// useState --> React hook for managing component state
import { useState } from "react";
import type { FormEvent } from "react";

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

export default function LoginPage() {
  // handle state for email, password and error message
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Handle form submission
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    console.log("Test log in:", { email, password });
    alert("Login submitted! (Test)");
  }

  return (
    <div>
      <h1>Log in</h1>
      <p> Only test so far. Not connected to backend!</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label>
            Email
            <input
              type="email"
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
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
            />
          </label>
        </div>

        {error && <p>{error}</p>}
        <button type="submit">Log in</button>
      </form>
    </div>
  );
}
