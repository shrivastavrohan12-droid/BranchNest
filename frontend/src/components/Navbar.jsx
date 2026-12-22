import React from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../authContext";
import "./navbar.css";

const Navbar = () => {
  const navigate = useNavigate();
  const { setCurrentUser } = useAuth();
  const logout = () => { localStorage.removeItem("token"); localStorage.removeItem("userId"); setCurrentUser(null); navigate("/auth"); };
  return (
    <nav>
      <div className="nav-bar">
        <Link to="/" className="nav-brand">
          <img
            src="https://www.github.com/images/modules/logos_page/GitHub-Mark.png"
            alt="GitHub Logo"
          />
          <h3>GitHub</h3>
        </Link>
        <input className="nav-toggle" id="nav-toggle" type="checkbox" aria-label="Menu" />
        <label className="nav-burger" htmlFor="nav-toggle">
          <span className="nav-burger-icon" />
        </label>
        <div className="nav-links">
          <Link to="/create">
            <p>Create a Repository</p>
          </Link>
          <Link to="/profile">
            <p>Profile</p>
          </Link>
          <button className="nav-logout" onClick={logout}>Sign out</button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
