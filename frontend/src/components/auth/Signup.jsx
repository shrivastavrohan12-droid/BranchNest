import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Box, Button } from "@primer/react";
import { PageHeader } from "@primer/react/drafts";
import { useAuth } from "../../auth/useAuth";
import api from "../../api";
import "./auth.css";

const Signup = () => {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    if (trimmedUsername.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.post("/signup", {
        email: trimmedEmail,
        password,
        username: trimmedUsername,
      });

      login(res.data.token, res.data.userId);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-logo-container">
        <img className="logo-login" src="/brand/logo.svg" alt="BranchNest Logo" />
      </div>

      <div className="login-box-wrapper">
        <div className="login-heading">
          <Box sx={{ padding: 1 }}>
            <PageHeader>
              <PageHeader.TitleArea variant="large">
                <PageHeader.Title>Sign Up</PageHeader.Title>
              </PageHeader.TitleArea>
            </PageHeader>
          </Box>
        </div>

        <form className="login-box" onSubmit={handleSignup}>
          <div>
            <label className="label" htmlFor="Username">
              Username
            </label>
            <input
              autoComplete="username"
              name="Username"
              id="Username"
              className="input"
              type="text"
              minLength={2}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="Email">
              Email address
            </label>
            <input
              autoComplete="email"
              name="Email"
              id="Email"
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="Password">
              Password
            </label>
            <input
              autoComplete="new-password"
              name="Password"
              id="Password"
              className="input"
              type="password"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            className="login-btn"
            disabled={loading}
            sx={{
              bg: "#6d4aff",
              color: "#ffffff",
              borderColor: "rgba(240, 246, 252, 0.14)",
              "&:hover:not([disabled])": {
                bg: "#5b38ee",
                color: "#ffffff",
              },
              "&:active:not([disabled])": {
                bg: "#4e2ed8",
              },
              "&:disabled": {
                bg: "#6d4aff",
                color: "rgba(255, 255, 255, 0.8)",
                opacity: 0.65,
              },
            }}
          >
            {loading ? "Creating account..." : "Signup"}
          </Button>
        </form>

        <div className="pass-box">
          <p>
            Already have an account? <Link to="/auth">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
