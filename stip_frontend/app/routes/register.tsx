import type { Route } from "../+types/root";
import type { FormEvent } from "react";
import { useState } from "react";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "STIP - Register" },
    {
      name: "description",
      content: "Create a new STIP account.",
    },
  ];
}

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!username || !email || !password) {
      setError("Please fill in username, email and password.");
      return;
    }

    console.log("Test register:", { username, email, password });
    alert("Register submitted! (Test)");
  }

  return (
    <div>
      <h1>Register</h1>
      <p> Only test so far. Not connected!</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
        </div>
        <div>
          <label>
            Email
            <input
              type="email"
              value={email}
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
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>

        {error && <p>{error}</p>}

        <button type="submit">Register</button>
      </form>
    </div>
  );
}
