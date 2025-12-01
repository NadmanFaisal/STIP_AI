import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import type { Route } from "../../.react-router/types/app/+types/root";
import "../styles/admin.css";


export function meta({ }: Route.MetaArgs) {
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
  const navigate = useNavigate();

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
    <div className="admin-container">
      <h1>Admin page</h1>
      <p>You are logged in as an admin</p>

      <button className="admin-button" onClick={() => navigate("/run-pipeline")}>Run data pipeline</button>
      <button className="admin-button" onClick={() => navigate("/retrain-model")}>Re-train model</button>
      <button className="admin-button" onClick={() => navigate("/available-models")}>Show all available models</button>
      <button className="admin-button" onClick={() => navigate("/monitor-performance")}>Monitor model performance</button>
      <button onClick={logout} className="admin-button logout-button">Log out</button>
    </div>
  );
}