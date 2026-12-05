import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User, Clock } from "lucide-react";
import { useAuth } from "../auth";
import AuthLayout from "../components/AuthLayout";

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const STRENGTH_LABEL = ["Too short", "Weak", "Fair", "Good", "Strong"];

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { login, register, expiredNotice, clearExpiredNotice } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pwScore = strength(password);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (isRegister && username.trim().length < 2) return setError("Pick a username of at least 2 characters.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    if (isRegister && password.length < 6) return setError("Use a password of at least 6 characters.");
    if (!password) return setError("Enter your password.");

    setBusy(true);
    try {
      if (isRegister) await register(username.trim(), email.trim(), password);
      else await login(email.trim(), password);
      clearExpiredNotice();
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <form className="auth__form" onSubmit={onSubmit} noValidate>
        <div className="brand brand--mobile">
          <span className="brand__mark">L</span>
          <span>Ledger</span>
        </div>
        <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
        <p className="muted">
          {isRegister ? "Start building your address book in seconds." : "Sign in to see your contacts."}
        </p>

        {expiredNotice && !isRegister && (
          <div className="notice">
            <Clock size={16} /> Your session expired. Please sign in again.
          </div>
        )}
        {!isRegister && state?.passwordReset && (
          <div className="notice" role="status">Password reset. Sign in with your new password.</div>
        )}

        {isRegister && (
          <label className="field">
            <span>Username</span>
            <div className="input">
              <User size={17} />
              <input
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="sakshi"
                autoFocus
              />
            </div>
          </label>
        )}

        <label className="field">
          <span>Email</span>
          <div className="input">
            <Mail size={17} />
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoFocus={!isRegister}
            />
          </div>
        </label>

        <label className="field">
          <span>Password</span>
          <div className="input">
            <Lock size={17} />
            <input
              type={showPw ? "text" : "password"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <button
              type="button"
              className="icon-btn icon-btn--ghost"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {isRegister && password && (
            <div className="meter" data-score={pwScore}>
              <div className="meter__bars">
                {[0, 1, 2, 3].map((i) => (
                  <i key={i} className={i < pwScore ? "on" : ""} />
                ))}
              </div>
              <small>{STRENGTH_LABEL[pwScore]}</small>
            </div>
          )}
        </label>

        {!isRegister && (
          <div className="auth__forgot">
            <Link to="/forgot-password" state={{ email }}>Forgot password?</Link>
          </div>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button className="btn btn--primary btn--block" disabled={busy}>
          {busy ? <span className="spinner" /> : null}
          {isRegister ? "Create account" : "Sign in"}
          {!busy && <ArrowRight size={17} />}
        </button>

        <p className="auth__switch">
          {isRegister ? "Already have an account?" : "New here?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
