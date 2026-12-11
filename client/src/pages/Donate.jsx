import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Icon, InlineError, Modal, useToast } from "../ui";

const iso = (offset) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const FORMS = ["Tablets", "Capsules", "Syrup", "Inhaler", "Injection", "Sachets", "Ointment", "Drops"];
const CATEGORIES = ["General", "Diabetes", "Cardiac", "Antibiotic", "Respiratory", "Analgesic", "Supplement", "Hydration", "Other"];
const DESTINATIONS = [
  ["NGO", "NGO & community clinics", "Mobile clinics and shelters"],
  ["Government", "Government hospitals", "Public wards and PHCs"],
  ["Patient", "Patients & caregivers", "Verified individual requests"],
];

const MIN_SHELF_DAYS = 90;

export default function Donate() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const earliest = useMemo(() => iso(MIN_SHELF_DAYS), []);

  const [form, setForm] = useState({
    name: "",
    generic: "",
    strength: "",
    form: "Tablets",
    category: "General",
    quantity: 100,
    batch: "",
    manufacturedOn: "",
    expiry: "",
    donor: user?.name || "",
    donorType: "Individual",
    location: user?.city || "",
    destinations: ["NGO", "Government", "Patient"],
    condition: "Sealed, room temperature",
    description: "",
    confirm: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  const set = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
  };

  const toggleDest = (name) => {
    setForm((f) => ({
      ...f,
      destinations: f.destinations.includes(name)
        ? f.destinations.filter((d) => d !== name)
        : [...f.destinations, name],
    }));
  };

  const pointsPreview = Math.min(200, Math.max(25, Math.round(Number(form.quantity || 0) * 0.5)));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Please enter the medicine name.");
    if (!form.expiry) return setError("Please choose an expiry date.");
    if (form.expiry < earliest) {
      return setError(
        `MedShare only accepts medicines with at least ${MIN_SHELF_DAYS} days of shelf life. This batch expires too soon.`
      );
    }
    if (Number(form.quantity) < 1) return setError("Quantity must be at least 1.");
    if (!form.destinations.length) return setError("Choose at least one destination.");
    if (!form.confirm) return setError("Please confirm the medicine is sealed and stored correctly.");

    setBusy(true);
    try {
      const data = await api.post("/medicines", form);
      setReceipt(data);
      setForm((f) => ({
        ...f,
        name: "",
        generic: "",
        strength: "",
        quantity: 100,
        batch: "",
        manufacturedOn: "",
        expiry: "",
        description: "",
        confirm: false,
      }));
      await refresh();
      toast.push(data.message, "ok", "Donation recorded");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const previewDays = form.expiry
    ? Math.round((new Date(`${form.expiry}T12:00:00`) - new Date()) / 86400000)
    : null;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Give medicine a second chance</span>
          <h1>Donate medicine that still has <em>life in it.</em></h1>
          <p>
            Add the batch details below. A pharmacist verifies every listing before it reaches a
            patient, and you earn reward points once it is accepted.
          </p>
        </div>
      </section>

      <section className="section tight">
        <div className="container donate-layout">
          <form className="panel" onSubmit={submit}>
            <div className="panel-head">
              <div>
                <h2>Medicine details</h2>
                <p>All fields marked are used for verification and traceability.</p>
              </div>
              <span className="chip chip-green">90-day rule</span>
            </div>

            <InlineError>{error}</InlineError>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="d-name">Medicine name</label>
                <input id="d-name" className="input" value={form.name} onChange={set("name")} placeholder="e.g. Metformin SR" />
              </div>
              <div className="field">
                <label htmlFor="d-generic">Generic name <span>(optional)</span></label>
                <input id="d-generic" className="input" value={form.generic} onChange={set("generic")} placeholder="e.g. Metformin hydrochloride" />
              </div>
              <div className="field">
                <label htmlFor="d-strength">Strength</label>
                <input id="d-strength" className="input" value={form.strength} onChange={set("strength")} placeholder="e.g. 500 mg" />
              </div>
              <div className="field">
                <label htmlFor="d-form">Form</label>
                <select id="d-form" value={form.form} onChange={set("form")}>
                  {FORMS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="d-cat">Category</label>
                <select id="d-cat" value={form.category} onChange={set("category")}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="d-qty">Quantity (units)</label>
                <input id="d-qty" className="input" type="number" min="1" value={form.quantity} onChange={set("quantity")} />
              </div>
              <div className="field">
                <label htmlFor="d-batch">Batch number</label>
                <input id="d-batch" className="input" value={form.batch} onChange={set("batch")} placeholder="e.g. MET-24A" />
              </div>
              <div className="field">
                <label htmlFor="d-mfg">Manufactured on <span>(optional)</span></label>
                <input id="d-mfg" className="input" type="date" value={form.manufacturedOn} onChange={set("manufacturedOn")} />
              </div>
              <div className="field">
                <label htmlFor="d-expiry">Expiry date</label>
                <input id="d-expiry" className="input" type="date" min={earliest} value={form.expiry} onChange={set("expiry")} />
              </div>
              <div className="field">
                <label htmlFor="d-donor">Donor name</label>
                <input id="d-donor" className="input" value={form.donor} onChange={set("donor")} />
              </div>
              <div className="field">
                <label htmlFor="d-dtype">Donor type</label>
                <select id="d-dtype" value={form.donorType} onChange={set("donorType")}>
                  {["Individual", "Pharmacy", "Hospital", "NGO", "Government", "Clinic"].map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="d-city">Pickup city</label>
                <input id="d-city" className="input" value={form.location} onChange={set("location")} placeholder="e.g. Pune, MH" />
              </div>
              <div className="field span-2">
                <label htmlFor="d-cond">Storage condition</label>
                <input id="d-cond" className="input" value={form.condition} onChange={set("condition")} placeholder="e.g. Sealed strips, room temperature" />
              </div>
              <div className="field span-2">
                <label htmlFor="d-desc">Notes for the pharmacist <span>(optional)</span></label>
                <textarea id="d-desc" className="textarea" value={form.description} onChange={set("description")} placeholder="Anything the receiving team should know — cold chain, prescription details, packaging…" />
              </div>
            </div>

            <div style={{ marginTop: 22 }}>
              <label className="field" style={{ marginBottom: 8 }}>
                <span style={{ fontSize: ".73rem", fontWeight: 600, color: "var(--ink-2)" }}>Route this donation to</span>
              </label>
              <div className="check-grid">
                {DESTINATIONS.map(([key, title, sub]) => (
                  <label key={key} className="check-card" style={{ alignItems: "flex-start" }}>
                    <input
                      type="checkbox"
                      checked={form.destinations.includes(key)}
                      onChange={() => toggleDest(key)}
                    />
                    <span>
                      <b style={{ display: "block", fontSize: ".79rem", color: "var(--ink)" }}>{title}</b>
                      <small style={{ color: "var(--muted)", fontSize: ".68rem" }}>{sub}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <label className="check-row">
                <input type="checkbox" checked={form.confirm} onChange={set("confirm")} />
                <span>
                  I confirm these medicines are in-date, sealed in their original packaging and have
                  been stored correctly. I understand MedShare never sells medicine.
                </span>
              </label>
            </div>

            <div className="form-actions">
              <button className="btn btn-primary btn-lg" disabled={busy}>
                {busy ? "Verifying…" : "Submit donation"}
                {!busy && <Icon name="arrow" size={16} />}
              </button>
              <span className="small muted">You will earn <b style={{ color: "var(--brand-2)" }}>+{pointsPreview} pts</b></span>
            </div>
          </form>

          <aside className="sticky">
            <div className="aside-panel" style={{ marginBottom: 16 }}>
              <h3>What happens next</h3>
              <div className="rule-list">
                {[
                  "A pharmacist reviews the batch, seals and storage notes.",
                  "Pickup is arranged with a verified volunteer or courier.",
                  "Stock is allocated to an NGO, hospital or patient request.",
                  `You earn ${pointsPreview} reward points once the donation is verified.`,
                ].map((text, i) => (
                  <div className="rule" key={text}>
                    <span className="num">{i + 1}</span>
                    <span>{text}</span>
                  </div>
                ))}
              </div>
              <hr className="divider" />
              <div className={`form-note ${previewDays !== null && previewDays < MIN_SHELF_DAYS ? "warn" : ""}`}>
                <Icon name="info" size={16} />
                <span>
                  {previewDays === null
                    ? `Expiry must be at least ${earliest} (90 days from today).`
                    : previewDays < MIN_SHELF_DAYS
                    ? `This batch has ${previewDays} days left. It will be diverted to safe disposal.`
                    : `This batch has ${previewDays} days of shelf life — inside the safe window.`}
                </span>
              </div>
            </div>

            <div className="aside-panel">
              <h3>Why the 90-day rule?</h3>
              <p className="small muted" style={{ marginBottom: 14 }}>
                A medicine needs enough shelf life to travel, be dispensed and be used safely. Anything
                closer to expiry is never redirected to a patient.
              </p>
              <div className="between" style={{ padding: "12px 14px", background: "#fff", borderRadius: 12, border: "1px solid var(--line)" }}>
                <span className="small muted">Accepted since</span>
                <b className="small" style={{ color: "var(--ink)" }}>{earliest}</b>
              </div>
              <Link className="link-arrow" to="/medicines" style={{ marginTop: 14, display: "inline-flex" }}>
                View the live inventory <Icon name="arrow" size={15} />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Donation recorded">
        {receipt ? (
          <>
            <div className="receipt">
              <div className="receipt-head">
                <span className="chip chip-green">Verified listing</span>
                <span className="receipt-code">{receipt.medicine.code}</span>
              </div>
              <div className="receipt-row"><span>Medicine</span><b>{receipt.medicine.name} {receipt.medicine.strength}</b></div>
              <div className="receipt-row"><span>Quantity</span><b>{receipt.medicine.quantity} units</b></div>
              <div className="receipt-row"><span>Shelf life</span><b>{receipt.medicine.daysLeft} days</b></div>
              <div className="receipt-row"><span>Routed to</span><b>{receipt.medicine.destinations.join(" · ")}</b></div>
              <div className="receipt-row"><span>Reward points</span><b style={{ color: "var(--brand-2)" }}>+{receipt.points} pts</b></div>
            </div>
            <p className="small muted">
              Our pharmacist team will confirm pickup. Track the listing in the medicine inventory.
            </p>
            <div className="form-actions" style={{ marginTop: 16 }}>
              <Link className="btn btn-primary" to="/medicines" onClick={() => setReceipt(null)}>View inventory</Link>
              <Link className="btn btn-outline" to="/rewards" onClick={() => setReceipt(null)}>Open rewards</Link>
            </div>
          </>
        ) : null}
      </Modal>
    </>
  );
}
