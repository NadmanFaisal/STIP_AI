import "./app.css";
import Home from "./routes/home";
import { Footer } from "./components/layout/Footer";
import { Navbar } from "./components/layout/Navbar";

export default function Root() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <main className="flex-1">
        <Navbar />
        <Home />
        <Footer />
      </main>
    </div>
  );
}
