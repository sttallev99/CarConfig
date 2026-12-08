import { useEffect, useState } from "react";
import { api, ApiError, getToken, setToken } from "../api/client";
import type { SavedConfiguration, User } from "../api/types";
import { formatPrice } from "../format";
import { useConfigurator } from "../store/useConfigurator";

export function AccountDialog({ onClose }: { onClose: () => void }) {
  const applyCodes = useConfigurator((s) => s.applyCodes);
  const [user, setUser] = useState<User | null>(null);
  const [mine, setMine] = useState<SavedConfiguration[]>([]);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function loadAccount() {
    if (!getToken()) return;
    try {
      setUser(await api.me());
      setMine(await api.myConfigurations());
    } catch {
      setToken(null); // expired or invalid token
      setUser(null);
    }
  }

  useEffect(() => {
    void loadAccount();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (mode === "register") await api.register(email, password);
      const { access_token } = await api.login(email, password);
      setToken(access_token);
      await loadAccount();
    } catch (err) {
      const detail = err instanceof ApiError ? err.detail : null;
      setError(typeof detail === "string" ? detail : "Please check email and password (min. 8 characters).");
    }
  }

  function logout() {
    setToken(null);
    setUser(null);
    setMine([]);
  }

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Account" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Close">
          ×
        </button>

        {user ? (
          <>
            <h2>My configurations</h2>
            <p className="muted small">Signed in as {user.email}</p>
            {mine.length === 0 && <p className="muted">Save a configuration while signed in and it appears here.</p>}
            <ul className="saved-list">
              {mine.map((c) => (
                <li key={c.share_code}>
                  <button
                    className="option-card"
                    onClick={() => {
                      applyCodes(c.option_codes);
                      onClose();
                    }}
                  >
                    <span className="option-text">
                      <span className="option-name">{c.model_name}</span>
                      <span className="option-hint">Code {c.share_code}</span>
                    </span>
                    <span className="option-price">{formatPrice(c.total_price)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button className="chip" onClick={logout}>
              Sign out
            </button>
          </>
        ) : (
          <form onSubmit={submit} className="form">
            <h2>{mode === "login" ? "Sign in" : "Create account"}</h2>
            <label>
              Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Password
              <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <p className="error small">{error}</p>}
            <button className="primary" type="submit">
              {mode === "login" ? "Sign in" : "Create account"}
            </button>
            <button type="button" className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "No account? Create one" : "Have an account? Sign in"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
