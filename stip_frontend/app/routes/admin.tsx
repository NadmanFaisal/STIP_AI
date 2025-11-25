import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import type {Route} from "../../.react-router/types/app/+types/root";


export function meta({}: Route.MetaArgs) {
    return [
        { title: "STIP - Admin page" },
        {
            name: "description",
            content: "STIP - Home page for logged in admins",
        }
    ]
}

// Admin page, only accessible for logged-in admins
export default function AdminPage() {

  const { token, logout, isHydrated, isAdmin } = useAuth();

  // Wait for react hydration to asure safe logins
  if (!isHydrated) {
    return <p>Loading...</p>;
  }

  // If no token found, navigate to login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If no admin status, navigate to user page instead
  if (!isAdmin) {
      return <Navigate to="/user" replace />;
  }

  return (
    <div>
      <h1>Admin page</h1>
      <p>You are logged in</p>
      <button onClick={logout}>Log out</button>
    </div>
  );
}