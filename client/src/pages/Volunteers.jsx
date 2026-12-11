import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import {
  Counter,
  EmptyState,
  Icon,
  InlineError,
  InlineOk,
  initials,
  useToast,
} from "../ui";

const AVAILABILITY = ["Weekends", "Weekday evenings", "Weekday mornings", "Flexible", "Mon & Thu", "On call"];
const ROLE_ICONS = {
  "Delivery volunteer": "truck",
  "Pharmacy assistant": "flask",
  "Care companion": "heartPulse",
  Driver: "truck",
  "Community outreach": "users",
  "Data & records": "clipboard",
};

const PERKS = [
  ["heartPulse", "Real, measurable impact", "Every shift moves verified medicine to someone who would otherwise go without."],
  ["award", "Reward points & badges", "Earn points for each shift, redeemable for health checks and care kits."],
  ["users", "A community that shows up", "Train with pharmacists and caregivers who do this every week."],
  ["clock", "Hours that fit your life", "Two-hour weekend routes or weekday evening calls — you choose."],
];

export default function Volunteers() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    name: user?.name || "",
    role: "Delivery volunteer",
    city: user?.city || "",
    availability: AVAILABILITY[0],
    phone: user?.phone || "",
    skills: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/volunteers");
      setData(res);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        name: f.name || user.name,
        city: f.city || user.city || "",
        phone: f.phone || user.phone || "",
      }));
    }
  }, [user]);

  const alreadyVolunteer = useMemo(
    () => Boolean(user && data?.volunteers?.some((v) => v.name === user.name)),
    [user, data]
  );

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.push("Sign in to register as a volunteer.", "error", "Sign in required");
      navigate("/login", { state: { from: location } });
      return;
    }
    setFormError("");
    if (!form.name.trim()) return setFormError("Please enter your name.");
    if (!form.city.trim()) return setFormError("Please add the city you can volunteer in.");
    setBusy(true);
    try {
      const res = await api.post("/volunteers", form);
      setDone(res);
      toast.push(res.message, "ok", "Welcome to the team");
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const roles = data?.roles || ["Delivery volunteer", "Pharmacy assistant", "Care companion", "Driver", "Community outreach", "Data & records"];
  const leaderboard = data?.leaderboard || [];

  return (
    <>
      <section className="page-hero">
        <div className="container vol-hero">
          <div>
            <span className="eyebrow">Volunteer network</span>
            <h1>Show up for someone <em>you may never meet.</em></h1>
            <p>
              Volunteers deliver medicine, check cold chains, sit with patients and keep care records
              honest. Two hours a week is enough to change a treatment story.
            </p>
            <div className="flex flex-wrap" style={{ marginTop: 20 }}>
              <a className="btn btn-primary" href="#join">
                <Icon name="heart" size={16} /> Join as a volunteer
              </a>
              <Link className="btn btn-outline" to="/patients">See care records</Link>
            </div>
          </div>
          <div className="vol-note">
            <Icon name="sparkle" size={18} />
            <span>
              Volunteers earn <b>40 reward points</b> on joining and <b>points for every verified shift</b>.
            </span>
          </div>
        </div>
      </section>

      <section className="stats-band">
        <div className="container">
          <div className="stats-grid">
            <div className="stat">
              <b><Counter value={data?.summary?.total ?? 0} /></b>
              <span>Active volunteers</span>
              <i>Across the MedShare network</i>
            </div>
            <div className="stat">
              <b><Counter value={data?.summary?.hours ?? 0} /></b>
              <span>Hours contributed</span>
              <i>Deliveries, calls and records</i>
            </div>
            <div className="stat">
              <b><Counter value={data?.summary?.cities ?? 0} /></b>
              <span>Cities covered</span>
              <i>Growing every month</i>
            </div>
            <div className="stat">
              <b>2 hrs</b>
              <span>Typical weekly shift</span>
              <i>Choose what fits your life</i>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">What you can do</span>
            <h2>Pick the role that <em>fits you.</em></h2>
            <p>Every role has a short training session and a pharmacist or coordinator on call.</p>
          </div>
          <div className="grid-3">
            {roles.map((role) => (
              <article className="card card-pad" key={role}>
                <span className="step-ico">
                  <Icon name={ROLE_ICONS[role] || "users"} size={22} />
                </span>
                <h3 style={{ fontFamily: "var(--font)", fontSize: "1rem", marginBottom: 6 }}>{role}</h3>
                <p className="small muted">
                  {role === "Delivery volunteer" && "Carry verified medicine from partner pharmacies to patients and clinics."}
                  {role === "Pharmacy assistant" && "Help pharmacists check seals, batches and expiry windows before dispatch."}
                  {role === "Care companion" && "Call or visit patients, log doses and flag anyone who needs urgent support."}
                  {role === "Driver" && "Cover longer routes and cold-chain boxes that need a vehicle."}
                  {role === "Community outreach" && "Run awareness camps and help families register for free medicine."}
                  {role === "Data & records" && "Keep records accurate and consented — the quiet backbone of trust."}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "#fff", borderBlock: "1px solid var(--line)" }}>
        <div className="container split">
          <div>
            <span className="eyebrow">Why volunteer</span>
            <h2 style={{ fontSize: "clamp(1.8rem,3.2vw,2.5rem)", margin: "14px 0 20px" }}>
              Good work, <em>properly supported.</em>
            </h2>
            <div className="grid-2">
              {PERKS.map(([icon, title, text]) => (
                <div key={title}>
                  <span className="step-ico" style={{ marginBottom: 10 }}>
                    <Icon name={icon} size={20} />
                  </span>
                  <h3 style={{ fontFamily: "var(--font)", fontSize: ".92rem", marginBottom: 4 }}>{title}</h3>
                  <p className="small muted">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="feature-panel">
            <div className="between" style={{ marginBottom: 14 }}>
              <h3 style={{ fontFamily: "var(--font)", fontSize: "1rem", margin: 0 }}>Top volunteers this month</h3>
              <span className="chip chip-green">Leaderboard</span>
            </div>
            {loading ? (
              <div className="loading-block"><span className="spinner dark" /> Loading volunteers…</div>
            ) : leaderboard.length ? (
              <div className="leaderboard">
                {leaderboard.map((v, i) => (
                  <div className="rank-row" key={v.id}>
                    <span className="rank">{i + 1}</span>
                    <span className="avatar green" style={{ width: 28, height: 28, fontSize: ".58rem" }}>{initials(v.name)}</span>
                    <b>{v.name}</b>
                    <span>{v.hours} hrs</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">No volunteers listed yet.</p>
            )}
            {error ? <InlineError>{error}</InlineError> : null}
          </div>
        </div>
      </section>

      <section className="section" id="join">
        <div className="container vol-layout">
          <form className="panel" onSubmit={submit}>
            <div className="panel-head">
              <div>
                <h2>Register as a volunteer</h2>
                <p>We will send a short induction and your first shift options.</p>
              </div>
              <span className="chip chip-green">+40 pts</span>
            </div>

            <InlineError>{formError}</InlineError>
            <InlineOk>{done ? done.message : ""}</InlineOk>
            {!user ? (
              <div className="inline-msg ok">
                <Icon name="lock" size={16} />
                <span>
                  Fill this in now.{" "}
                  <Link to="/login" state={{ from: location }} style={{ fontWeight: 700, textDecoration: "underline" }}>
                    Sign in
                  </Link>{" "}
                  to submit your registration.
                </span>
              </div>
            ) : null}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="v-name">Full name</label>
                <input id="v-name" className="input" value={form.name} onChange={set("name")} placeholder="Your name" />
              </div>
              <div className="field">
                <label htmlFor="v-phone">Phone</label>
                <input id="v-phone" className="input" value={form.phone} onChange={set("phone")} placeholder="+91 …" />
              </div>
              <div className="field">
                <label htmlFor="v-role">Preferred role</label>
                <select id="v-role" value={form.role} onChange={set("role")}>
                  {roles.map((r) => <option key={r}>{r}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="v-city">City</label>
                <input id="v-city" className="input" value={form.city} onChange={set("city")} placeholder="e.g. Pune" />
              </div>
              <div className="field span-2">
                <label htmlFor="v-avail">Availability</label>
                <select id="v-avail" value={form.availability} onChange={set("availability")}>
                  {AVAILABILITY.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>
              <div className="field span-2">
                <label htmlFor="v-skills">Skills or notes <span>(optional)</span></label>
                <textarea id="v-skills" className="textarea" value={form.skills} onChange={set("skills")} placeholder="Languages, driving licence, medical background, areas you can cover…" />
              </div>
            </div>

            <div className="form-note" style={{ marginTop: 16 }}>
              <Icon name="shield" size={16} />
              <span>
                Volunteers receive safeguarding and cold-chain training. Patient details stay confidential.
              </span>
            </div>

            <div className="form-actions">
              <button className="btn btn-primary btn-lg" disabled={busy || Boolean(done)}>
                {done ? "Registered" : busy ? "Registering…" : user ? "Join the team" : "Sign in to join"}
                {!done && !busy ? <Icon name="arrow" size={16} /> : null}
              </button>
              {done ? <Link className="btn btn-outline" to="/rewards">See your points</Link> : null}
            </div>
          </form>

          <aside className="sticky">
            <div className="aside-panel" style={{ marginBottom: 16 }}>
              <h3>Your first month</h3>
              <div className="rule-list">
                {[
                  "A 45-minute online induction with our coordinator.",
                  "Safeguarding and cold-chain basics.",
                  "Shadow one shift with an experienced volunteer.",
                  "Choose your weekly slot and start delivering care.",
                ].map((t, i) => (
                  <div className="rule" key={t}><span className="num">{i + 1}</span><span>{t}</span></div>
                ))}
              </div>
            </div>
            <div className="aside-panel">
              <h3>Volunteer pledge</h3>
              <ul className="side-list">
                <li><Icon name="check" size={18} /><span>I will only handle medicine I have been trained for.</span></li>
                <li><Icon name="check" size={18} /><span>I will keep patient information private.</span></li>
                <li><Icon name="check" size={18} /><span>I will flag anything unsafe instead of guessing.</span></li>
              </ul>
            </div>
          </aside>
        </div>

        <div className="container" style={{ marginTop: 34 }}>
          <div className="between wrap" style={{ marginBottom: 16 }}>
            <div>
              <span className="eyebrow">Directory</span>
              <h2 style={{ fontSize: "1.5rem", marginTop: 6 }}>Meet the volunteers</h2>
            </div>
            <span className="chip chip-plain">{data?.volunteers?.length ?? 0} people</span>
          </div>

          {loading ? (
            <div className="skeleton-grid">
              <div className="skeleton" style={{ height: 120 }} />
              <div className="skeleton" style={{ height: 120 }} />
              <div className="skeleton" style={{ height: 120 }} />
            </div>
          ) : data?.volunteers?.length ? (
            <div className="grid-3">
              {data.volunteers.map((v) => (
                <article className="card card-pad" key={v.id} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  <span className="record-avatar" style={{ width: 42, height: 42, fontSize: ".75rem" }}>{initials(v.name)}</span>
                  <div style={{ minWidth: 0 }}>
                    <b style={{ color: "var(--ink)", fontSize: ".92rem" }}>{v.name}</b>
                    <div className="small muted">{v.role} · {v.city || "—"}</div>
                    <div className="med-tags" style={{ marginTop: 8 }}>
                      <span>{v.hours} hrs</span>
                      <span>{v.availability}</span>
                      <span>{v.code}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState icon="users" title="No volunteers yet" action={<a className="btn btn-primary" href="#join">Be the first</a>}>
              The directory fills up as people join. Yours could be the first name here.
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
