import "./app.css";
// Outlet is a special React router component --> "Render the child route here"
import { Outlet } from "react-router-dom";
// Shared layout components
import { Footer } from "./components/layout/Footer";
import { Navbar } from "./components/layout/Navbar";

// Root route component
export default function Root() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      {/* Main content area where child routes will render*/}
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
