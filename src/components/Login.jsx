import { useState } from "react";
import { Coffee, Eye, EyeOff, LogIn } from "lucide-react";

export default function Login({ onLogin }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      if (!(await onLogin(form.get("email"), form.get("password")))) {
        setError(
          "Unable to sign in. Check your email and password, or contact your administrator.",
        );
      }
    } catch (failure) {
      setError(
        failure.status === 400
          ? failure.message
          : "Sign in is unavailable. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="brand-mark">
            <Coffee size={23} />
          </span>{" "}
          orderly<span className="brand-dot">.</span>
        </div>
        <h1 id="login-title">Welcome back</h1>
        <p className="login-subtitle">Sign in to manage your store.</p>
        <form onSubmit={submit} className="login-form">
          {error && (
            <p id="login-error" className="form-error" role="alert">
              {error}
            </p>
          )}
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            maxLength={254}
            required
            autoFocus
            disabled={busy}
            aria-describedby={error ? "login-error" : undefined}
          />
          <label htmlFor="login-password">Password</label>
          <div className="password-field">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={1024}
              required
              disabled={busy}
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button
            type="submit"
            className="primary-button login-submit"
            disabled={busy}
          >
            <LogIn size={17} /> {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
        {import.meta.env.DEV && (
          <div className="demo-accounts">
            <strong>Demo accounts</strong>
            <p>
              Admin: <code>olivia@example.com</code>
              <br />
              Staff: <code>sokha@example.com</code>
            </p>
            <p>
              Password: <code>Orderly123!</code>
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
