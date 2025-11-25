import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import type {Route} from "../../.react-router/types/app/+types/root";


export function meta({}: Route.MetaArgs) {
    return [
        { title: "STIP - User page" },
        {
            name: "description",
            content: "STIP - Home page for logged in users",
        }
    ]
}

// Default export from this file --> Home page for logged in users
export default function UserPage() {
  const { token, logout, isHydrated } = useAuth();

  // Wait for react hydration to asure safe logins
  if (!isHydrated) {
    return <p>Loading...</p>;
  }

  // If no token found, navigate to login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div>
      <h1>User page</h1>
      <p>You are logged in</p>
      <button onClick={logout}>Log out</button>
    </div>
  );
}