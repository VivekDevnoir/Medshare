import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import {
  EmptyState,
  Icon,
  InlineError,
  Modal,
  Ring,
  StatusChip,
  formatDate,
  initials,
  useToast,
} from "../ui";

const GENDERS = ["Female", "Male", "Other"];
const BLANK = {
  name: "",
  age: 45,
  gender: "Female",
  phone: "",
  city: "",
  condition: "",
  medicines: "",
  adherence: 80,
  lastVisit: "",
  nextRefill: "",
  volunteerId: "",
  notes: "",
  consent: true,
};

const isoToday = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d.toISOString().slice(0, 10);
};

const addDays = (iso, n) => {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

function refillChip(patient) {
  if (patient.daysToRefill === null) return <span className="chip chip-plain">No refill set</span>;
  if (patient.daysToRefill < 0)
    return <span className="chip chip-rose">Refill overdue</span>;
  if (patient.daysToRefill <= 3)
    return <span className="chip chip-rose">Refill in {patient.daysToRefill}d</span>;
  if (patient.daysToRefill <= 7)
    return <span className="chip chip-amber">Refill in {patient.daysToRefill}d</span>;
  return <span className="chip chip-green">Refill {formatDate(patient.nextRefill)}</span>;
}

export default function Patients() {
  const { user } = useAuth();
  const toast = useToast();

  const [patients, setPatients] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  const [editor, setEditor] = useState(null); // { mode, form, id }
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [detail, setDetail] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get("/patients");
      setPatients(data.patients);
      setVolunteers(data.volunteers || []);
      setSummary(data.summary);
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

  const visible = useMemo(() => {
    if (filter === "Attention") return patients.filter((p) => p.needsAttention);
    if (filter === "Refills") return patients.filter((p) => p.daysToRefill !== null && p.daysToRefill <= 7);
    return patients;
  }, [patients, filter]);

  const openCreate = () => {
    setFormError("");
    setEditor({
      mode: "create",
      id: null,
      form: { ...BLANK, city: user?.city || "", lastVisit: isoToday(), nextRefill: addDays(isoToday(), 30) },
    });
  };

  const openEdit = (p) => {
    setFormError("");
    setEditor({
      mode: "edit",
      id: p.id,
      form: {
        name: p.name,
        age: p.age,
        gender: p.gender,
        phone: p.phone,
        city: p.city,
        condition: p.condition,
        medicines: p.medicines.join(", "),
        adherence: p.adherence,
        lastVisit: p.lastVisit || "",
        nextRefill: p.nextRefill || "",
        volunteerId: p.volunteerId || "",
        notes: p.notes,
        consent: p.consent,
      },
    });
  };

  const setField = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setEditor((ed) => ({ ...ed, form: { ...ed.form, [key]: value } }));
  };

  const save = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!editor.form.name.trim()) return setFormError("Patient name is required.");
    setSaving(true);
    try {
      const payload = {
        ...editor.form,
        medicines: editor.form.medicines
          ? editor.form.medicines.split(",").map((m) => m.trim()).filter(Boolean)
          : [],
        age: Number(editor.form.age),
        adherence: Number(editor.form.adherence),
        volunteerId: editor.form.volunteerId || null,
      };
      const data =
        editor.mode === "create"
          ? await api.post("/patients", payload)
          : await api.patch(`/patients/${editor.id}`, payload);
      toast.push(data.message, "ok", editor.mode === "create" ? "Patient added" : "Record updated");
      setEditor(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const logDose = async (p) => {
    setBusyId(p.id);
    try {
      const data = await api.post(`/patients/${p.id}/log-dose`, {});
      toast.push(data.message, "ok", "Dose logged");
      await load();
    } catch (err) {
      toast.push(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete the care record for ${p.name}? This cannot be undone.`)) return;
    setBusyId(p.id);
    try {
      const data = await api.del(`/patients/${p.id}`);
      toast.push(data.message, "ok", "Record deleted");
      setDetail(null);
      await load();
    } catch (err) {
      toast.push(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container between wrap">
          <div>
            <span className="eyebrow">Consent-first care</span>
            <h1>Patient records that <em>keep care going.</em></h1>
            <p>
              Track medicines, refill dates and adherence so nobody runs out of treatment. Records are
              private, consented and used only to coordinate care.
            </p>
          </div>
          <button className="btn btn-primary" onClick={openCreate}>
            <Icon name="plus" size={16} /> Add patient
          </button>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="stat-cards">
            <div className="stat-card">
              <span>Records tracked</span>
              <b>{summary?.total ?? patients.length}</b>
            </div>
            <div className="stat-card warn">
              <span>Need attention</span>
              <b>{summary?.attention ?? 0}</b>
            </div>
            <div className="stat-card">
              <span>Average adherence</span>
              <b>{summary?.avgAdherence ?? 0}%</b>
            </div>
            <div className="stat-card">
              <span>Refills due (7 days)</span>
              <b>{summary?.refillsDue ?? 0}</b>
            </div>
          </div>

          <div className="toolbar">
            <div className="seg" role="tablist" aria-label="Filter patient records">
              {["All", "Attention", "Refills"].map((f) => (
                <button
                  key={f}
                  className={filter === f ? "active" : ""}
                  onClick={() => setFilter(f)}
                  role="tab"
                  aria-selected={filter === f}
                >
                  {f}
                </button>
              ))}
            </div>
            <span className="chip chip-plain" style={{ marginLeft: "auto" }}>
              {visible.length} showing
            </span>
          </div>

          {error ? (
            <EmptyState
              icon="alert"
              title="We could not load patient records"
              action={<button className="btn btn-primary" onClick={load}>Try again</button>}
            >
              {error}
            </EmptyState>
          ) : loading ? (
            <div className="patient-grid">
              <div className="skeleton" style={{ height: 96 }} />
              <div className="skeleton" style={{ height: 96 }} />
              <div className="skeleton" style={{ height: 96 }} />
            </div>
          ) : visible.length ? (
            <div className="patient-grid">
              {visible.map((p) => (
                <article key={p.id} className={`patient-card${p.needsAttention ? " attention" : ""}`}>
                  <div className="patient-id">
                    <span className="record-avatar">{initials(p.name)}</span>
                  </div>
                  <div className="patient-main">
                    <div className="patient-name">
                      <b>{p.name}</b>
                      <StatusChip status={p.status === "attention" ? "attention" : "stable"} />
                      {refillChip(p)}
                    </div>
                    <div className="patient-sub">
                      {p.code} · {p.age} yrs · {p.gender} · {p.city || "—"} · {p.condition || "No condition noted"}
                    </div>
                    <div className="med-tags">
                      {p.medicines.length ? (
                        p.medicines.map((m) => <span key={m}>{m}</span>)
                      ) : (
                        <span>No medicines listed</span>
                      )}
                    </div>
                    {p.volunteerName ? (
                      <div className="small muted" style={{ marginTop: 8 }}>
                        <Icon name="users" size={13} style={{ display: "inline-block", verticalAlign: "-2px" }} />{" "}
                        {p.volunteerName} · last visit {formatDate(p.lastVisit)}
                      </div>
                    ) : null}
                  </div>
                  <div className="patient-side">
                    <Ring value={p.adherence} label={`${p.adherence}%`} />
                    <div className="patient-actions">
                      <button className="icon-btn" title="Log a dose" onClick={() => logDose(p)} disabled={busyId === p.id}>
                        <Icon name={busyId === p.id ? "refresh" : "check"} size={15} />
                      </button>
                      <button className="icon-btn" title="View details" onClick={() => setDetail(p)}>
                        <Icon name="clipboard" size={15} />
                      </button>
                      <button className="icon-btn" title="Edit record" onClick={() => openEdit(p)}>
                        <Icon name="edit" size={15} />
                      </button>
                      <button className="icon-btn danger" title="Delete record" onClick={() => remove(p)}>
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="heartPulse"
              title={filter === "All" ? "No patient records yet" : "Nothing in this view"}
              action={
                filter === "All" ? (
                  <button className="btn btn-primary" onClick={openCreate}>
                    <Icon name="plus" size={16} /> Add the first patient
                  </button>
                ) : (
                  <button className="btn btn-outline" onClick={() => setFilter("All")}>Show all records</button>
                )
              }
            >
              {filter === "All"
                ? "Add a patient to track medicines, refill reminders and adherence in one place."
                : "Try another filter to see the rest of your care records."}
            </EmptyState>
          )}

          <div className="panel" style={{ marginTop: 26 }}>
            <div className="between wrap" style={{ alignItems: "flex-start" }}>
              <div>
                <h2 style={{ fontFamily: "var(--font)", fontSize: "1.05rem", marginBottom: 6 }}>
                  How record tracking helps
                </h2>
                <p className="small muted" style={{ maxWidth: "72ch" }}>
                  A dose logged today is medication taken tomorrow. Refill alerts fire before a patient
                  runs out, and volunteers can see who needs a visit first. Records can be deleted at
                  any time by the patient or caregiver.
                </p>
              </div>
              <Link className="btn btn-outline btn-sm" to="/request">
                Request medicine <Icon name="arrow" size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- detail modal */}
      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Patient record" wide>
        {detail ? (
          <>
            <div className="record-head">
              <div className="record-user">
                <span className="record-avatar">{initials(detail.name)}</span>
                <div>
                  <b>{detail.name}</b>
                  <span>{detail.code} · {detail.age} yrs · {detail.gender}</span>
                </div>
              </div>
              <StatusChip status={detail.status === "attention" ? "attention" : "stable"} />
            </div>

            <div className="adherence">
              <Ring value={detail.adherence} label={`${detail.adherence}%`} sub="adherence" />
              <div style={{ width: "100%" }}>
                <div className="between" style={{ marginBottom: 6 }}>
                  <b className="small" style={{ color: "var(--ink)" }}>Treatment summary</b>
                  {refillChip(detail)}
                </div>
                <div className="small muted">
                  {detail.condition || "No condition recorded"} · Last visit {formatDate(detail.lastVisit)}
                  {detail.volunteerName ? ` · Care volunteer ${detail.volunteerName}` : ""}
                </div>
              </div>
            </div>

            <div className="kv-grid">
              <div className="kv"><span>Phone</span><b>{detail.phone || "—"}</b></div>
              <div className="kv"><span>City</span><b>{detail.city || "—"}</b></div>
              <div className="kv"><span>Next refill</span><b>{formatDate(detail.nextRefill)}</b></div>
              <div className="kv"><span>Consent</span><b>{detail.consent ? "Record sharing allowed" : "Restricted"}</b></div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <span className="eyebrow no-line">Current medicines</span>
              <div className="med-tags" style={{ marginTop: 8 }}>
                {detail.medicines.length ? detail.medicines.map((m) => <span key={m}>{m}</span>) : <span>None listed</span>}
              </div>
            </div>

            {detail.notes ? <div className="detail-note">{detail.notes}</div> : null}

            <div className="form-actions" style={{ marginTop: 20 }}>
              <button className="btn btn-primary" onClick={() => logDose(detail)} disabled={busyId === detail.id}>
                <Icon name="check" size={16} /> Log a dose (+2 pts)
              </button>
              <button className="btn btn-outline" onClick={() => { setDetail(null); openEdit(detail); }}>
                <Icon name="edit" size={16} /> Edit record
              </button>
              <button className="btn btn-danger" onClick={() => remove(detail)} disabled={busyId === detail.id}>
                <Icon name="trash" size={16} /> Delete
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      {/* ------------------------------------------------------------ editor modal */}
      <Modal
        open={Boolean(editor)}
        onClose={() => setEditor(null)}
        title={editor?.mode === "create" ? "Add patient record" : "Edit patient record"}
        wide
      >
        {editor ? (
          <form onSubmit={save}>
            <InlineError>{formError}</InlineError>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="p-name">Patient name</label>
                <input id="p-name" className="input" value={editor.form.name} onChange={setField("name")} placeholder="Full name" />
              </div>
              <div className="field">
                <label htmlFor="p-age">Age</label>
                <input id="p-age" className="input" type="number" min="0" max="120" value={editor.form.age} onChange={setField("age")} />
              </div>
              <div className="field">
                <label htmlFor="p-gender">Gender</label>
                <select id="p-gender" value={editor.form.gender} onChange={setField("gender")}>
                  {GENDERS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="p-phone">Phone</label>
                <input id="p-phone" className="input" value={editor.form.phone} onChange={setField("phone")} placeholder="+91 …" />
              </div>
              <div className="field">
                <label htmlFor="p-city">City</label>
                <input id="p-city" className="input" value={editor.form.city} onChange={setField("city")} placeholder="e.g. Pune" />
              </div>
              <div className="field">
                <label htmlFor="p-cond">Condition</label>
                <input id="p-cond" className="input" value={editor.form.condition} onChange={setField("condition")} placeholder="e.g. Type 2 Diabetes" />
              </div>
              <div className="field span-2">
                <label htmlFor="p-meds">Medicines <span>(comma separated)</span></label>
                <input id="p-meds" className="input" value={editor.form.medicines} onChange={setField("medicines")} placeholder="Metformin SR 500 mg, Vitamin D3" />
              </div>
              <div className="field">
                <label htmlFor="p-adh">Adherence (%)</label>
                <input id="p-adh" className="input" type="number" min="0" max="100" value={editor.form.adherence} onChange={setField("adherence")} />
              </div>
              <div className="field">
                <label htmlFor="p-vol">Care volunteer</label>
                <select id="p-vol" value={editor.form.volunteerId} onChange={setField("volunteerId")}>
                  <option value="">Unassigned</option>
                  {volunteers.map((v) => (
                    <option key={v.id} value={v.id}>{v.name} — {v.role}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="p-visit">Last visit</label>
                <input id="p-visit" className="input" type="date" value={editor.form.lastVisit} onChange={setField("lastVisit")} />
              </div>
              <div className="field">
                <label htmlFor="p-refill">Next refill</label>
                <input id="p-refill" className="input" type="date" value={editor.form.nextRefill} onChange={setField("nextRefill")} />
              </div>
              <div className="field span-2">
                <label htmlFor="p-notes">Care notes</label>
                <textarea id="p-notes" className="textarea" value={editor.form.notes} onChange={setField("notes")} placeholder="Delivery preferences, living situation, cold-chain needs…" />
              </div>
            </div>

            <label className="check-row" style={{ marginTop: 16 }}>
              <input type="checkbox" checked={editor.form.consent} onChange={setField("consent")} />
              <span>The patient or caregiver consents to this record being used for care coordination.</span>
            </label>

            <div className="form-actions">
              <button className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : editor.mode === "create" ? "Add patient" : "Save changes"}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setEditor(null)}>Cancel</button>
            </div>
          </form>
        ) : null}
      </Modal>
    </>
  );
}
