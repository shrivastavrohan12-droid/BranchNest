import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import logo from "../assets/github-mark-white.svg";
import "./navbar.css";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/auth");
  };

  return (
    <nav aria-label="Main navigation">
      <div className="nav-bar">
        <Link to="/" className="nav-brand">
          <img src={logo} alt="GitHub Clone Logo" />
          <h3>GitHub</h3>
        </Link>

        <button
          type="button"
          className={`nav-burger${menuOpen ? " is-open" : ""}`}
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="nav-burger-icon" />
        </button>

        <div id="primary-nav" className={`nav-links${menuOpen ? " is-open" : ""}`}>
          <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
            Repositories
          </NavLink>
          <NavLink to="/create" className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
            Create a Repository
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
            Profile
          </NavLink>
          <button type="button" className="nav-logout" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
