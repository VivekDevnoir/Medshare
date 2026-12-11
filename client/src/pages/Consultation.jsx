import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import {
  EmptyState,
  Icon,
  InlineError,
  Modal,
  StatusChip,
  dayMonth,
  formatDate,
  initials,
  useToast,
} from "../ui";

const TONE = { mint: "green", amber: "gold", blue: "blue", rose: "rose" };

const SUPPORT = [
  ["Video call", "video", "Join from any phone with a stable connection."],
  ["Phone call", "phone", "The doctor calls you at your slot — no app needed."],
  ["In person", "pin", "At a partner clinic or government hospital OPD."],
];

export default function Consultation() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [meta, setMeta] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [receipt, setReceipt] = useState(null);

  const [form, setForm] = useState({
    doctor: "Dr. Meera Joshi",
    date: "",
    slot: "10:30",
    mode: "Video call",
    patient: user?.name || "",
    phone: user?.phone || "",
    concern: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const base = await api.get("/consultations/doctors");
      setMeta(base);
      setForm((f) => ({
        ...f,
        date: f.date || base.today,
        slot: base.slots?.includes(f.slot) ? f.slot : base.slots?.[0] || "10:30",
      }));
      if (user) {
        const mine = await api.get("/consultations");
        setAppointments(mine.appointments || []);
      } else {
        setAppointments([]);
      }
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({ ...f, patient: f.patient || user.name, phone: f.phone || user.phone || "" }));
    }
  }, [user]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const selectedDoctor = useMemo(
    () => meta?.doctors?.find((d) => d.name === form.doctor) || meta?.doctors?.[0],
    [meta, form.doctor]
  );

  const book = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.push("Sign in to book a free consultation.", "error", "Sign in required");
      navigate("/login", { state: { from: location } });
      return;
    }
    setFormError("");
    if (!form.date) return setFormError("Choose a consultation date.");
    if (!form.patient.trim()) return setFormError("Patient name is required.");
    setBusy(true);
    try {
      const res = await api.post("/consultations", form);
      setReceipt(res);
      toast.push(res.message, "ok", "Consultation booked");
      setForm((f) => ({ ...f, concern: "" }));
      await load();
      await refresh();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (appt) => {
    if (!window.confirm(`Cancel the appointment with ${appt.doctor} on ${formatDate(appt.date)}?`)) return;
    try {
      const res = await api.patch(`/consultations/${appt.id}/cancel`, {});
      toast.push(res.message, "ok", "Appointment cancelled");
      await load();
    } catch (err) {
      toast.push(err.message, "error");
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container between wrap">
          <div>
            <span className="eyebrow">Care beyond medicine</span>
            <h1>Talk to a doctor, <em>free of cost.</em></h1>
            <p>
              Medicine works better with advice. Patients receiving medicine from MedShare can book a
              30-minute consultation with a verified doctor by video, phone or in person.
            </p>
          </div>
          <a className="btn btn-primary" href="#book">
            <Icon name="calendar" size={16} /> Book a consultation
          </a>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">The panel</span>
            <h2>Verified doctors, <em>real time.</em></h2>
            <p>Every doctor on the panel donates time each week. Booking earns you 25 care points.</p>
          </div>

          {loading ? (
            <div className="skeleton-grid">
              <div className="skeleton" style={{ height: 170 }} />
              <div className="skeleton" style={{ height: 170 }} />
              <div className="skeleton" style={{ height: 170 }} />
              <div className="skeleton" style={{ height: 170 }} />
            </div>
          ) : (
            <div className="doctor-grid">
              {(meta?.doctors || []).map((d) => (
                <article className="doctor-card" key={d.id}>
                  <div className="doctor-top">
                    <span className={`avatar ${TONE[d.tone] || ""}`}>{initials(d.name.replace("Dr. ", ""))}</span>
                    <div>
                      <b>{d.name}</b>
                      <div className="doc-spec">{d.specialty}</div>
                    </div>
                  </div>
                  <div className="doctor-meta">
                    <div><span>Experience</span><b>{d.experience}</b></div>
                    <div><span>Languages</span><b>{d.languages}</b></div>
                    <div><span>Next slot</span><b style={{ color: "var(--brand-2)" }}>{d.next}</b></div>
                  </div>
                  <button
                    className="btn btn-outline btn-sm btn-block"
                    onClick={() => {
                      setForm((f) => ({ ...f, doctor: d.name }));
                      document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    Choose {d.name.split(" ")[1]}
                  </button>
                </article>
              ))}
            </div>
          )}

          {error ? <div style={{ marginTop: 18 }}><InlineError>{error}</InlineError></div> : null}
        </div>
      </section>

      <section className="section" id="book" style={{ background: "#fff", borderBlock: "1px solid var(--line)" }}>
        <div className="container consult-layout">
          <form className="panel" onSubmit={book}>
            <div className="panel-head">
              <div>
                <h2>Book a consultation</h2>
                <p>Slots are live. Confirmation is instant and a reminder is sent by SMS.</p>
              </div>
              <span className="chip chip-green">Free · +25 pts</span>
            </div>

            <InlineError>{formError}</InlineError>
            {!user ? (
              <div className="inline-msg ok">
                <Icon name="lock" size={16} />
                <span>
                  Fill this in now.{" "}
                  <Link to="/login" state={{ from: location }} style={{ fontWeight: 700, textDecoration: "underline" }}>
                    Sign in
                  </Link>{" "}
                  to confirm the appointment.
                </span>
              </div>
            ) : null}

            <div className="form-grid">
              <div className="field span-2">
                <label htmlFor="c-doctor">Doctor</label>
                <select id="c-doctor" value={form.doctor} onChange={set("doctor")}>
                  {(meta?.doctors || []).map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} — {d.specialty}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="c-date">Date</label>
                <input id="c-date" className="input" type="date" min={meta?.today} value={form.date} onChange={set("date")} />
              </div>
              <div className="field">
                <label htmlFor="c-slot">Time slot</label>
                <select id="c-slot" value={form.slot} onChange={set("slot")}>
                  {(meta?.slots || []).map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="c-mode">How would you like to meet?</label>
                <select id="c-mode" value={form.mode} onChange={set("mode")}>
                  {(meta?.modes || ["Video call", "Phone call", "In person"]).map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="c-patient">Patient name</label>
                <input id="c-patient" className="input" value={form.patient} onChange={set("patient")} placeholder="Who is the consultation for?" />
              </div>
              <div className="field span-2">
                <label htmlFor="c-phone">Phone <span>(for the call)</span></label>
                <input id="c-phone" className="input" value={form.phone} onChange={set("phone")} placeholder="+91 …" />
              </div>
              <div className="field span-2">
                <label htmlFor="c-concern">What would you like to discuss?</label>
                <textarea id="c-concern" className="textarea" value={form.concern} onChange={set("concern")} placeholder="Symptoms, medicines you are taking, test results, refill questions…" />
              </div>
            </div>

            {selectedDoctor ? (
              <div className="form-note" style={{ marginTop: 16 }}>
                <Icon name="stethoscope" size={16} />
                <span>
                  {selectedDoctor.name} · {selectedDoctor.specialty} · {selectedDoctor.experience} experience ·{" "}
                  {selectedDoctor.languages}
                </span>
              </div>
            ) : null}

            <div className="form-actions">
              <button className="btn btn-primary btn-lg" disabled={busy || loading}>
                {busy ? "Confirming…" : user ? "Confirm booking" : "Sign in to book"}
                {!busy ? <Icon name="arrow" size={16} /> : null}
              </button>
              <span className="small muted">No card, no fee, ever.</span>
            </div>
          </form>

          <aside className="sticky">
            <div className="aside-panel" style={{ marginBottom: 16 }}>
              <h3>How consultations work</h3>
              <div className="rule-list">
                {[
                  "Choose a doctor, date and time that suit you.",
                  "Tell us briefly what you need help with.",
                  "You get a confirmation code and reminder.",
                  "Join by video, receive a call, or visit the clinic.",
                ].map((t, i) => (
                  <div className="rule" key={t}><span className="num">{i + 1}</span><span>{t}</span></div>
                ))}
              </div>
            </div>

            <div className="aside-panel">
              <h3>Three ways to meet</h3>
              <ul className="side-list">
                {SUPPORT.map(([title, icon, text]) => (
                  <li key={title}>
                    <Icon name={icon} size={18} />
                    <span><b>{title}</b> — {text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="between wrap" style={{ marginBottom: 18 }}>
            <div>
              <span className="eyebrow">Your appointments</span>
              <h2 style={{ fontSize: "1.5rem", marginTop: 6 }}>Upcoming &amp; past visits</h2>
            </div>
            {user ? <span className="chip chip-plain">{appointments.length} total</span> : null}
          </div>

          {!user ? (
            <EmptyState
              icon="lock"
              title="Sign in to see your appointments"
              action={<Link className="btn btn-primary" to="/login" state={{ from: location }}>Sign in</Link>}
            >
              Your consultation codes, times and doctors appear here after booking.
            </EmptyState>
          ) : appointments.length ? (
            <div style={{ maxWidth: 760 }}>
              {appointments.map((a) => {
                const d = dayMonth(a.date);
                return (
                  <div className="appointment" key={a.id}>
                    <div className="appt-date">
                      <b>{d.d}</b>
                      <span>{d.m}</span>
                    </div>
                    <div className="appt-main">
                      <b>{a.doctor} <span className="muted" style={{ fontWeight: 500 }}>· {a.specialty}</span></b>
                      <span>{a.slot} · {a.mode} · {a.patient} · <span style={{ fontFamily: "ui-monospace, monospace" }}>{a.code}</span></span>
                    </div>
                    <StatusChip status={a.status} />
                    {a.status === "Confirmed" ? (
                      <button className="btn btn-danger btn-sm" onClick={() => cancel(a)}>Cancel</button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="calendar" title="No consultations booked yet">
              Book a free 30-minute consultation — it is included with every medicine request.
            </EmptyState>
          )}
        </div>
      </section>

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Consultation confirmed">
        {receipt ? (
          <>
            <div className="receipt">
              <div className="receipt-head">
                <StatusChip status={receipt.appointment.status} />
                <span className="receipt-code">{receipt.appointment.code}</span>
              </div>
              <div className="receipt-row"><span>Doctor</span><b>{receipt.appointment.doctor}</b></div>
              <div className="receipt-row"><span>Specialty</span><b>{receipt.appointment.specialty}</b></div>
              <div className="receipt-row"><span>When</span><b>{formatDate(receipt.appointment.date, { day: "numeric", month: "long" })} · {receipt.appointment.slot}</b></div>
              <div className="receipt-row"><span>Mode</span><b>{receipt.appointment.mode}</b></div>
              <div className="receipt-row"><span>Patient</span><b>{receipt.appointment.patient}</b></div>
              <div className="receipt-row"><span>Points earned</span><b style={{ color: "var(--brand-2)" }}>+{receipt.points} pts</b></div>
            </div>
            <p className="small muted">
              Keep this code handy. The doctor&apos;s team will call {receipt.appointment.phone || "you"} shortly before the slot.
            </p>
            <div className="form-actions" style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => setReceipt(null)}>Done</button>
              <Link className="btn btn-outline" to="/rewards" onClick={() => setReceipt(null)}>View points</Link>
            </div>
          </>
        ) : null}
      </Modal>
    </>
  );
}
