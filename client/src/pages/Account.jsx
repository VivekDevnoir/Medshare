import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Icon, StatusChip, formatDate, initials } from "../ui";

const QUICK = [
  ["package", "Medicine inventory", "Browse verified stock", "/medicines"],
  ["heart", "Donate medicine", "Give before expiry", "/donate"],
  ["clipboard", "Request medicine", "Free for patients", "/request"],
  ["heartPulse", "Patient records", "Track refills & adherence", "/patients"],
  ["users", "Volunteer", "Join a care shift", "/volunteers"],
  ["stethoscope", "Consultation", "Talk to a doctor free", "/consultation"],
];

export default function Account() {
  const { user, wallet } = useAuth();
  const [patients, setPatients] = useState([]);
  const [summary, setSummary] = useState(null);
  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);

  const load = useCallback(async () => {
    const results = await Promise.allSettled([
      api.get("/patients"),
      api.get("/requests"),
      api.get("/consultations"),
    ]);
    if (results[0].status === "fulfilled") {
      setPatients(results[0].value.patients || []);
      setSummary(results[0].value.summary || null);
    }
    if (results[1].status === "fulfilled") setRequests(results[1].value.requests || []);
    if (results[2].status === "fulfilled") setAppointments(results[2].value.appointments || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const points = wallet?.points ?? 0;
  const tier = wallet?.tier;
  const attention = patients.filter((p) => p.needsAttention);
  const upcoming = appointments.filter((a) => a.status === "Confirmed");
  const openRequests = requests.filter((r) => !["Delivered", "Cancelled"].includes(r.status));

  return (
    <section className="section tight">
      <div className="container">
        <div className="dash-hero">
          <div>
            <span className="eyebrow on-dark">Your dashboard</span>
            <h1>Hello, {user?.name?.split(" ")[0]}.</h1>
            <p>
              {user?.role === "admin"
                ? "You are viewing the network as an administrator."
                : `Signed in as ${user?.role} · ${user?.email}`}
            </p>
            <div className="flex flex-wrap" style={{ marginTop: 16 }}>
              <Link className="btn btn-light btn-sm" to="/donate"><Icon name="heart" size={15} /> Donate</Link>
              <Link className="btn btn-outline btn-sm" to="/request" style={{ color: "#fff", borderColor: "rgba(255,255,255,.3)" }}>
                Request
              </Link>
              <Link className="btn btn-outline btn-sm" to="/rewards" style={{ color: "#fff", borderColor: "rgba(255,255,255,.3)" }}>
                Rewards
              </Link>
            </div>
          </div>
          <div className="dash-points">
            <b>{Number(points).toLocaleString("en-IN")}</b>
            <span>{tier ? `${tier.name} tier` : "Care points"}</span>
            {tier?.next ? (
              <div className="small" style={{ color: "#9fc0b5", marginTop: 6 }}>{tier.toNext} pts to {tier.next.name}</div>
            ) : null}
          </div>
        </div>

        <div className="stat-cards">
          <div className="stat-card">
            <span>Patient records</span>
            <b>{summary?.total ?? patients.length}</b>
          </div>
          <div className="stat-card warn">
            <span>Need attention</span>
            <b>{summary?.attention ?? attention.length}</b>
          </div>
          <div className="stat-card">
            <span>Open requests</span>
            <b>{openRequests.length}</b>
          </div>
          <div className="stat-card">
            <span>Upcoming consults</span>
            <b>{upcoming.length}</b>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: "start" }}>
          <div className="panel">
            <div className="between" style={{ marginBottom: 16 }}>
              <div>
                <h2 style={{ fontFamily: "var(--font)", fontSize: "1.02rem", margin: 0 }}>Care follow-ups</h2>
                <p className="small muted" style={{ marginTop: 3 }}>Patients who may need a call or a refill.</p>
              </div>
              <Link className="link-arrow" to="/patients">All records <Icon name="arrow" size={14} /></Link>
            </div>
            {attention.length ? (
              <div style={{ display: "grid", gap: 10 }}>
                {attention.slice(0, 4).map((p) => (
                  <div className="schedule-row" key={p.id} style={{ background: "#fff" }}>
                    <span className="avatar green" style={{ width: 30, height: 30, fontSize: ".6rem" }}>{initials(p.name)}</span>
                    <b>{p.name}</b>
                    <span className={`chip ${p.adherence < 70 ? "chip-rose" : "chip-amber"}`}>{p.adherence}% adherence</span>
                    <span className="chip chip-plain">
                      {p.daysToRefill === null ? "No refill" : p.daysToRefill < 0 ? "Refill overdue" : `Refill ${p.daysToRefill}d`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">No urgent follow-ups. Every tracked patient is on schedule.</p>
            )}
          </div>

          <div className="panel">
            <div className="between" style={{ marginBottom: 16 }}>
              <div>
                <h2 style={{ fontFamily: "var(--font)", fontSize: "1.02rem", margin: 0 }}>Recent requests</h2>
                <p className="small muted" style={{ marginTop: 3 }}>Track medicine from review to delivery.</p>
              </div>
              <Link className="link-arrow" to="/request">Open <Icon name="arrow" size={14} /></Link>
            </div>
            {requests.length ? (
              <div style={{ display: "grid", gap: 10 }}>
                {requests.slice(0, 4).map((r) => (
                  <div key={r.id} className="between" style={{ padding: "10px 12px", borderRadius: 11, border: "1px solid var(--line)", background: "#fff", gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <b style={{ display: "block", color: "var(--ink)", fontSize: ".82rem" }}>{r.medicineName}</b>
                      <span className="small muted">{r.quantity} units · {formatDate(r.created)} · {r.code}</span>
                    </div>
                    <StatusChip status={r.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="small muted">No medicine requests yet. Requesting is free and takes a minute.</p>
            )}
          </div>
        </div>

        <div className="panel" style={{ marginTop: 22 }}>
          <div className="between" style={{ marginBottom: 16 }}>
            <div>
              <h2 style={{ fontFamily: "var(--font)", fontSize: "1.02rem", margin: 0 }}>Upcoming consultations</h2>
              <p className="small muted" style={{ marginTop: 3 }}>Free 30-minute visits with verified doctors.</p>
            </div>
            <Link className="link-arrow" to="/consultation">Book <Icon name="arrow" size={14} /></Link>
          </div>
          {upcoming.length ? (
            <div style={{ display: "grid", gap: 9 }}>
              {upcoming.slice(0, 3).map((a) => (
                <div className="appointment" key={a.id} style={{ marginBottom: 0 }}>
                  <span className="appt-date">
                    <b>{formatDate(a.date, { day: "2-digit" })}</b>
                    <span>{formatDate(a.date, { month: "short" })}</span>
                  </span>
                  <div className="appt-main">
                    <b>{a.doctor}</b>
                    <span>{a.slot} · {a.mode} · {a.code}</span>
                  </div>
                  <StatusChip status={a.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="small muted">No upcoming consultations. Book one free of cost whenever you need it.</p>
          )}
        </div>

        <div className="panel" style={{ marginTop: 22 }}>
          <h2 style={{ fontFamily: "var(--font)", fontSize: "1.02rem", marginBottom: 14 }}>Quick actions</h2>
          <div className="grid-3">
            {QUICK.map(([icon, title, text, to]) => (
              <Link
                key={to}
                to={to}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: "1px solid var(--line)",
                  background: "var(--mint-2)",
                }}
              >
                <span className="step-ico" style={{ width: 34, height: 34, borderRadius: 10, margin: 0 }}>
                  <Icon name={icon} size={17} />
                </span>
                <span>
                  <b style={{ display: "block", color: "var(--ink)", fontSize: ".86rem" }}>{title}</b>
                  <small className="muted">{text}</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
