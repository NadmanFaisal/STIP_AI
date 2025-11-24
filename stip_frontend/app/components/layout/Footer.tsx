// Import GitLab
import { FaGitlab } from "react-icons/fa";

// Footer component with no props
export function Footer() {
  return (
    <footer className="footer">
      <h4>
        Copyright {new Date().getFullYear()} STIP - Swedish Transport
        Intelligence Platform | All rights reserved
      </h4>
      <div className="footerLinks">
        <a
          href="https://git.chalmers.se/courses/dit826/2025/team8"
          target="_blank"
          rel="noreferrer"
        >
          <FaGitlab size={20} />
        </a>
      </div>
    </footer>
  );
}
