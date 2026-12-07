import { useState } from "react";
import { api } from "../api/client.js";
import { Icon } from "./Icons.jsx";
import { extractErrorMessage } from "../utils/constants.js";

export default function AuthForm({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (mode === "signup" && name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (mode === "login" && !password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const data =
        mode === "signup"
          ? await api.signup({ name: name.trim(), email: email.trim(), password })
          : await api.login({ email: email.trim(), password });
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-showcase" aria-hidden="true">
        <div className="auth-showcase-brand">
          <div className="brand-badge-light">
            <Icon name="sparkles" size={20} />
          </div>
          <span>Expense Tracker</span>
        </div>

        <div className="auth-showcase-copy">
          <h1>Clarity for every rupee, dollar, and goal.</h1>
          <p>
            Track income and expenses in real time, explore interactive reports, and stay
            ahead of monthly budgets & savings targets.
          </p>
        </div>

        <div className="auth-preview-card">
          <span className="auth-preview-label">Monthly Cashflow</span>
          <strong className="auth-preview-amount tabular-nums">+$24,850.00</strong>
          <div className="auth-preview-pills">
            <span>Live PostgreSQL Sync</span>
            <span>Smart Budgets</span>
            <span>Visual Reports</span>
          </div>
        </div>
      </div>

      <main className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <div className="brand-badge-purple">
              <Icon name="sparkles" size={18} />
            </div>
            <div>
              <strong>Expense Tracker</strong>
              <span>Personal Finance</span>
            </div>
          </div>

          <h2 className="auth-heading">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h2>
          <p className="auth-sub">
            {mode === "signup"
              ? "Start tracking your spending, budgets, and savings goals."
              : "Sign in to access your synced financial dashboard."}
          </p>

          <div className="segmented-control" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`seg-btn ${mode === "login" ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={`seg-btn ${mode === "signup" ? "active" : ""}`}
              onClick={() => {
                setMode("signup");
                setError("");
              }}
            >
              Sign up
            </button>
          </div>

          {error && (
            <div className="alert-error" role="alert">
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {mode === "signup" && (
              <div className="field">
                <label htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  minLength={2}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "At least 8 characters" : "Enter password"}
                minLength={mode === "signup" ? 8 : 1}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting}
            >
              {submitting
                ? "Please wait..."
                : mode === "signup"
                ? "Create Account"
                : "Log In"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
