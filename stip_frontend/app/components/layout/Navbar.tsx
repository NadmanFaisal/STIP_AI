import { Link } from "react-router-dom";

export function Navbar() {
  return (
    <nav className="navbar">
      <h1 className="logo">STIP</h1>
      <ul className="nav-links">
        <li>
          <Link to="/">Home</Link>
        </li>
        <li>
          <Link to="/login">Sign in</Link>
        </li>
        <li>
          <Link to="/logout">Sign out</Link>
        </li>
        <li>
          <Link to="/predictions">Predictions</Link>
        </li>
      </ul>
    </nav>
  );
}
