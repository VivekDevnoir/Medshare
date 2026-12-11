import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { EmptyState, Icon, InlineError, Modal, StatusChip, formatDate, useToast } from "../ui";

const FLOW = ["Under review", "Approved", "Reserved", "Delivered"];
const FLOW_URGENT = ["Priority review", "Approved", "Reserved", "Delivered"];
const MODES = ["Pickup point", "Home delivery", "NGO collection"];

function Timeline({ status }) {
  const flow = status === "Priority review" ? FLOW_URGENT : FLOW;
  const index = flow.indexOf(status);
  if (status === "Cancelled") return <div className="dest-row" style={{ marginTop: 10 }}><StatusChip status="Cancelled" /></div>;
  return (
    <div className="timeline">
      {flow.map((step, i) => (
        <div key={step} className={`tl${i < index ? " done" : ""}${i === index ? " current" : ""}`}>
          {step}
        </div>
      ))}
    </div>
  );
}

export default function Request() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [medicines, setMedicines] = useState([]);
  const [requests, setRequests] = useState([]);
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  const [form, setForm] = useState({
    medicineId: "",
    quantity: 10,
    patient: "",
    phone: "",
    city: user?.city || "",
    urgency: "Standard",
    mode: MODES[0],
    note: "",
  });

  useEffect(() => {
    const id = searchParams.get("medicine");
    if (id) setForm((f) => ({ ...f, medicineId: id }));
  }, [searchParams]);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, patient: f.patient || user.name, phone: f.phone || user.phone || "", city: f.city || user.city || "" }));
  }, [user]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .get("/medicines?sort=expiry")
      .then((data) => {
        if (!alive) return;
        setMedicines(data.medicines);
        setForm((f) => {
          if (f.medicineId && data.medicines.some((m) => String(m.id) === String(f.medicineId))) return f;
          return data.medicines.length ? { ...f, medicineId: String(data.medicines[0].id) } : f;
        });
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [tick]);

  useEffect(() => {
    if (!user) {
      setRequests([]);
      return undefined;
    }
    let alive = true;
    api
      .get("/requests")
      .then((data) => alive && setRequests(data.requests))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, tick]);

  const selected = useMemo(
    () => medicines.find((m) => String(m.id) === String(form.medicineId)) || null,
    [medicines, form.medicineId]
  );

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.push("Create a free account or sign in to submit a medicine request.", "error", "Sign in required");
      navigate("/login", { state: { from: location } });
      return;
    }
    setError("");
    if (!form.medicineId) return setError("Choose a medicine from the live inventory.");
    if (!form.patient.trim()) return setError("Patient name is required.");
    if (Number(form.quantity) < 1) return setError("Quantity must be at least 1.");
    if (selected && Number(form.quantity) > selected.quantity) {
      return setError(`Only ${selected.quantity} units of this medicine are available.`);
    }

    setBusy(true);
    try {
      const data = await api.post("/requests", form);
      setReceipt(data.request);
      toast.push(data.message, "ok", "Request created");
      setForm((f) => ({ ...f, note: "", quantity: 10, urgency: "Standard" }));
      setTick((t) => t + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Patient requests</span>
          <h1>Ask for the medicine <em>you need.</em></h1>
          <p>
            Requests are free. We reserve the stock, verify the prescription where required and
            connect you with a delivery volunteer or pickup point near you.
          </p>
        </div>
      </section>

      <section className="section tight">
        <div className="container request-layout">
          <form className="panel" onSubmit={submit}>
            <div className="panel-head">
              <div>
                <h2>Request medicine</h2>
                <p>Requests are reviewed by a pharmacist before dispatch.</p>
              </div>
              <span className="chip chip-blue">Free of cost</span>
            </div>

            <InlineError>{error}</InlineError>
            {!user ? (
              <div className="inline-msg ok">
                <Icon name="lock" size={16} />
                <span>
                  You can fill this in now.{" "}
                  <Link to="/login" state={{ from: location }} style={{ fontWeight: 700, textDecoration: "underline" }}>
                    Sign in
                  </Link>{" "}
                  to submit and track your request.
                </span>
              </div>
            ) : null}

            <div className="form-grid">
              <div className="field span-2">
                <label htmlFor="r-medicine">Medicine</label>
                <select id="r-medicine" value={form.medicineId} onChange={set("medicineId")} disabled={loading}>
                  {loading ? <option>Loading inventory…</option> : null}
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.strength} — {m.quantity} units · expiry {formatDate(m.expiry)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="r-qty">Quantity needed</label>
                <input id="r-qty" className="input" type="number" min="1" max={selected?.quantity || 999} value={form.quantity} onChange={set("quantity")} />
              </div>
              <div className="field">
                <label htmlFor="r-urgency">Urgency</label>
                <select id="r-urgency" value={form.urgency} onChange={set("urgency")}>
                  <option>Standard</option>
                  <option>Urgent</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="r-patient">Patient name</label>
                <input id="r-patient" className="input" value={form.patient} onChange={set("patient")} placeholder="Full name of the patient" />
              </div>
              <div className="field">
                <label htmlFor="r-phone">Phone <span>(for delivery updates)</span></label>
                <input id="r-phone" className="input" value={form.phone} onChange={set("phone")} placeholder="+91 …" />
              </div>
              <div className="field">
                <label htmlFor="r-city">City / area</label>
                <input id="r-city" className="input" value={form.city} onChange={set("city")} placeholder="e.g. Pune" />
              </div>
              <div className="field">
                <label htmlFor="r-mode">How should we deliver?</label>
                <select id="r-mode" value={form.mode} onChange={set("mode")}>
                  {MODES.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="field span-2">
                <label htmlFor="r-note">Prescription / concern <span>(optional)</span></label>
                <textarea id="r-note" className="textarea" value={form.note} onChange={set("note")} placeholder="Dosage, doctor's prescription details, or anything the pharmacist should know…" />
              </div>
            </div>

            <div className="form-note" style={{ marginTop: 16 }}>
              <Icon name="shield" size={16} />
              <span>
                Prescription-only medicine is dispensed only after pharmacist verification. Your
                details are used for this request and care follow-up only.
              </span>
            </div>

            <div className="form-actions">
              <button className="btn btn-primary btn-lg" disabled={busy || loading}>
                {busy ? "Reserving stock…" : user ? "Submit request" : "Sign in to submit"}
                {!busy && <Icon name="arrow" size={16} />}
              </button>
              <span className="small muted">Most requests are reviewed within 24 hours.</span>
            </div>
          </form>

          <aside className="sticky">
            <div className="aside-panel" style={{ marginBottom: 16 }}>
              <h3>Selected medicine</h3>
              {selected ? (
                <>
                  <div className="schedule" style={{ gap: 6 }}>
                    <div className="schedule-row"><span className="dot" /><b>{selected.name} {selected.strength}</b></div>
                  </div>
                  <div className="receipt" style={{ margin: "14px 0 0", padding: 14 }}>
                    <div className="receipt-row"><span>Available</span><b>{selected.quantity} units</b></div>
                    <div className="receipt-row"><span>Batch</span><b>{selected.batch || "—"}</b></div>
                    <div className="receipt-row"><span>Expiry</span><b>{formatDate(selected.expiry)}</b></div>
                    <div className="receipt-row"><span>Shelf life</span><b>{selected.daysLeft} days</b></div>
                    <div className="receipt-row"><span>Donor</span><b>{selected.donor}</b></div>
                  </div>
                  <div className="dest-row" style={{ marginTop: 12 }}>
                    {selected.destinations.map((d) => (
                      <span key={d} className="chip chip-green">{d === "Government" ? "Govt." : d}</span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="small muted">Choose a medicine to see its batch and safety details.</p>
              )}
            </div>

            <div className="aside-panel">
              <h3>Track every step</h3>
              <div className="rule-list">
                {["We reserve the stock as soon as you submit.", "A pharmacist reviews the prescription.", "A volunteer or NGO confirms delivery.", "You can follow the status from this page."].map((t, i) => (
                  <div className="rule" key={t}><span className="num">{i + 1}</span><span>{t}</span></div>
                ))}
              </div>
              {!user ? (
                <Link className="btn btn-primary btn-block btn-sm" to="/login" state={{ from: location }} style={{ marginTop: 16 }}>
                  Sign in to track
                </Link>
              ) : null}
            </div>
          </aside>
        </div>

        <div className="container" style={{ marginTop: 34 }}>
          <div className="between wrap" style={{ marginBottom: 16 }}>
            <div>
              <span className="eyebrow">Your requests</span>
              <h2 style={{ fontSize: "1.5rem", marginTop: 6 }}>Status tracking</h2>
            </div>
            {user ? <span className="chip chip-plain">{requests.length} total</span> : null}
          </div>

          {!user ? (
            <EmptyState icon="lock" title="Sign in to see your requests" action={<Link className="btn btn-primary" to="/login" state={{ from: location }}>Sign in</Link>}>
              Every request gets a tracking ID and a live status timeline.
            </EmptyState>
          ) : requests.length ? (
            requests.map((r) => (
              <div key={r.id} className={`request-card${r.urgency === "Urgent" ? " urgent" : ""}`}>
                <div className="request-top">
                  <div>
                    <b>{r.medicineName}</b>
                    <div className="small muted">
                      {r.quantity} units · {r.patient} · {r.mode}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="request-code">{r.code}</span>
                    <div style={{ marginTop: 7 }}><StatusChip status={r.status} /></div>
                  </div>
                </div>
                <Timeline status={r.status} />
                <div className="between" style={{ marginTop: 6 }}>
                  <span className="small muted">Requested {formatDate(r.created)} · {r.city || "—"}</span>
                  <span className={`chip ${r.urgency === "Urgent" ? "chip-rose" : "chip-plain"}`}>{r.urgency}</span>
                </div>
              </div>
            ))
          ) : (
            <EmptyState icon="clipboard" title="No requests yet">
              Once you submit a medicine request, its tracking ID and status timeline appear here.
            </EmptyState>
          )}
        </div>
      </section>

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Request submitted">
        {receipt ? (
          <>
            <div className="receipt">
              <div className="receipt-head">
                <StatusChip status={receipt.status} />
                <span className="receipt-code">{receipt.code}</span>
              </div>
              <div className="receipt-row"><span>Medicine</span><b>{receipt.medicineName}</b></div>
              <div className="receipt-row"><span>Quantity</span><b>{receipt.quantity} units</b></div>
              <div className="receipt-row"><span>Patient</span><b>{receipt.patient}</b></div>
              <div className="receipt-row"><span>Urgency</span><b>{receipt.urgency}</b></div>
              <div className="receipt-row"><span>Collection</span><b>{receipt.mode}</b></div>
            </div>
            <p className="small muted">
              Save your request ID. A pharmacist will review it and the status here updates when the
              stock is approved and dispatched.
            </p>
            <div className="form-actions" style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => setReceipt(null)}>Track requests</button>
              <Link className="btn btn-outline" to="/consultation">Book a free consultation</Link>
            </div>
          </>
        ) : null}
      </Modal>
    </>
  );
}
