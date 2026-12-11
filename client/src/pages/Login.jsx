import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth";
import { Icon, InlineError, Logo } from "../ui";

const ROLES = [
  ["donor", "Donor", "I want to donate medicine"],
  ["patient", "Patient / caregiver", "I need medicine for someone"],
  ["volunteer", "Volunteer", "I want to help deliver care"],
  ["ngo", "NGO / hospital", "We distribute medicine"],
];

const POINTS = [
  "Browse a verified medicine inventory — never sold, always free",
  "Request medicine and track every status change",
  "Keep consented patient records with refill alerts",
  "Earn reward points for donating, volunteering and caring",
];

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState(searchParams.get("mode") === "register" ? "register" : "login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "donor",
    phone: "",
    city: "",
  });

  const from = location.state?.from?.pathname || "/account";

  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, from, navigate]);

  useEffect(() => {
    setError("");
  }, [mode]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await login(form.email.trim(), form.password);
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          phone: form.phone,
          city: form.city,
        });
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Link to="/" aria-label="MedShare home" style={{ marginBottom: 28 }}>
          <Logo light />
        </Link>
        <span className="eyebrow on-dark">Join the network</span>
        <h2>
          Medicine should reach
          <br />
          people, <em>not landfills.</em>
        </h2>
        <p>
          One free account connects you to verified medicine, consented care records, volunteer shifts
          and free doctor consultations.
        </p>
        <div className="auth-points">
          {POINTS.map((p) => (
            <div className="auth-point" key={p}>
              <Icon name="check" size={18} />
              <span>{p}</span>
            </div>
          ))}
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p>
            {mode === "login"
              ? "Sign in to donate, request medicine or continue a patient's care."
              : "Free forever. No card required, and never a charge for medicine."}
          </p>

          <div className="tabs">
            <button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>
              Sign in
            </button>
            <button className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>
              Register
            </button>
          </div>

          <InlineError>{error}</InlineError>

          <form onSubmit={submit}>
            {mode === "register" ? (
              <>
                <div className="field" style={{ marginBottom: 12 }}>
                  <label htmlFor="a-name">Full name</label>
                  <input id="a-name" className="input" value={form.name} onChange={set("name")} placeholder="Your full name" autoComplete="name" />
                </div>
                <div className="field" style={{ marginBottom: 12 }}>
                  <label>I am joining as</label>
                  <div className="check-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
                    {ROLES.map(([key, title]) => (
                      <label key={key} className="check-card">
                        <input
                          type="radio"
                          name="role"
                          checked={form.role === key}
                          onChange={() => setForm((f) => ({ ...f, role: key }))}
                        />
                        <span style={{ fontSize: ".78rem" }}>{title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            <div className="field" style={{ marginBottom: 12 }}>
              <label htmlFor="a-email">Email address</label>
              <input id="a-email" className="input" type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" autoComplete="email" />
            </div>

            <div className="field" style={{ marginBottom: 12 }}>
              <label htmlFor="a-pass">Password</label>
              <input
                id="a-pass"
                className="input"
                type="password"
                value={form.password}
                onChange={set("password")}
                placeholder={mode === "register" ? "At least 6 characters" : "Your password"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
              />
            </div>

            {mode === "register" ? (
              <div className="form-grid" style={{ marginBottom: 12 }}>
                <div className="field">
                  <label htmlFor="a-phone">Phone <span>(optional)</span></label>
                  <input id="a-phone" className="input" value={form.phone} onChange={set("phone")} placeholder="+91 …" autoComplete="tel" />
                </div>
                <div className="field">
                  <label htmlFor="a-city">City <span>(optional)</span></label>
                  <input id="a-city" className="input" value={form.city} onChange={set("city")} placeholder="e.g. Pune" autoComplete="address-level2" />
                </div>
              </div>
            ) : null}

            <button className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create free account"}
              {!busy ? <Icon name="arrow" size={16} /> : null}
            </button>
          </form>

          <p className="auth-foot">
            {mode === "login" ? (
              <>
                New to MedShare?{" "}
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  style={{ background: "none", border: 0, padding: 0, color: "var(--brand-2)", fontWeight: 700, cursor: "pointer" }}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  style={{ background: "none", border: 0, padding: 0, color: "var(--brand-2)", fontWeight: 700, cursor: "pointer" }}
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
