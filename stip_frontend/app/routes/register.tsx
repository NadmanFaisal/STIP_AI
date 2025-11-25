import type { Route } from "../+types/root";
import type { FormEvent } from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "STIP - Register" },
    {
      name: "description",
      content: "Create a new STIP account.",
    },
  ];
}

// Django endpoint
const REGISTER_URL = "http://127.0.0.1:8000/api/register/";

export default function RegisterPage() {
  console.log("HEEEEEEELOOOOOOOOOOOOOO DEEEEEEEEBUUUUUGGGG");
  console.log("HEEEEEEELOOOOOOOOOOOOOO DEEEEEEEEBUUUUUGGGG");
  console.log("HEEEEEEELOOOOOOOOOOOOOO DEEEEEEEEBUUUUUGGGG");
  console.log("HEEEEEEELOOOOOOOOOOOOOO DEEEEEEEEBUUUUUGGGG");
  console.log("HEEEEEEELOOOOOOOOOOOOOO DEEEEEEEEBUUUUUGGGG");


  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // to send users to login page after successful login
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!username || !email || !password) {
      setError("Please fill in username, email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(REGISTER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      if (!response.ok) {
        throw new Error("Registration failed. Please check your details.");
      }

      const data = await response.json();
      console.log("Registered user:", data);

      setSuccess("Account created successfully. You can now log in.");
      setUsername("");
      setEmail("");
      setPassword("");

      // small delay then navigate to login page
      setTimeout(() => navigate("/login"), 1000);
    } catch (err: any) {
      setError(err.message ?? "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>Register</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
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
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </label>
        </div>

        {error && <p style={{ color: "red" }}>{error}</p>}
        {success && <p style={{ color: "green" }}>{success}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Registering..." : "Register"}
        </button>
      </form>
    </div>
  );
}
