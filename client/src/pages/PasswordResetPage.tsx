import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import AuthLayout from "../components/AuthLayout";

export default function PasswordResetPage({ mode }: { mode: "forgot" | "reset" }) {
  const isReset = mode === "reset";
  const { hash, state } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token") ?? "";
  const validLink = /^[a-f0-9]{64}$/.test(token);
  const navigate = useNavigate();
  const { logout, clearExpiredNotice } = useAuth();
  const [email, setEmail] = useState<string>(state?.email ?? "");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (isReset && !validLink) return;
    if (isReset && (password.length < 6 || new TextEncoder().encode(password).length > 72)) {
      setError("Use a password of at least 6 characters and at most 72 bytes.");
      return;
    }
    if (isReset && password !== confirmation) {
      setError("The passwords don’t match.");
      return;
    }

    setBusy(true);
    try {
      if (isReset) {
        await api.resetPassword(token, password);
        logout();
        clearExpiredNotice();
        navigate("/login", { replace: true, state: { passwordReset: true } });
      } else {
        const result = await api.forgotPassword(email.trim());
        setNotice(result.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const showForm = isReset ? validLink : !notice;
  return (
    <AuthLayout>
      <form className="auth__form" onSubmit={submit}>
        <div className="brand brand--mobile">
          <span className="brand__mark">L</span> Ledger
        </div>
        <h2>{isReset ? "Reset your password" : "Forgot your password?"}</h2>
        {showForm && (
          <p className="muted">
            {isReset ? "Choose a new password for your Ledger account." : "Enter your account email to request a reset link."}
          </p>
        )}

        {showForm && (isReset ? (
          <>
            <label className="field">
              <span>New password</span>
              <div className="input">
                <Lock size={17} />
                <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required autoFocus />
              </div>
            </label>
            <label className="field">
              <span>Confirm new password</span>
              <div className="input">
                <Lock size={17} />
                <input type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
              </div>
            </label>
          </>
        ) : (
          <label className="field">
            <span>Email</span>
            <div className="input">
              <Mail size={17} />
              <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required autoFocus />
            </div>
          </label>
        ))}

        {error && <p className="form-error" role="alert">{error}</p>}
        {isReset && !validLink && <p className="form-error" role="alert">This reset link is invalid or has expired.</p>}
        {notice && <div className="notice" role="status">{notice}</div>}
        {showForm && (
          <button className="btn btn--primary btn--block" disabled={busy}>
            {busy && <span className="spinner" />}
            {isReset ? "Reset password" : "Send reset link"}
          </button>
        )}
        {isReset && <p className="auth__switch"><Link to="/forgot-password">Request a new link</Link></p>}
        <p className="auth__switch"><Link to="/login">Back to sign in</Link></p>
      </form>
    </AuthLayout>
  );
}
