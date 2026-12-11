import { Link, useNavigate } from "react-router-dom";
import { daysText, formatDate, Icon, Modal, Ring } from "../ui";

const DEST_CLASS = { NGO: "chip-green", Government: "chip-amber", Patient: "chip-blue" };

function daysClass(days) {
  if (days <= 30) return "low";
  if (days <= 90) return "soon";
  return "";
}

export function MedCard({ medicine, onOpen, showActions = true }) {
  const navigate = useNavigate();
  const m = medicine;
  return (
    <article className="med-card-item rise">
      <div className="med-top">
        <span className="med-ico">
          <Icon name={m.form?.toLowerCase().includes("inhaler") ? "activity" : "pill"} size={21} />
        </span>
        <div>
          <div className="med-name">
            {m.name} <span style={{ color: "var(--muted)", fontWeight: 500 }}>{m.strength}</span>
          </div>
          <div className="med-sub">
            {m.generic} · {m.form}
          </div>
        </div>
        <span className={`days ${daysClass(m.daysLeft)}`}>{daysText(m.daysLeft)}</span>
      </div>

      <div className="med-facts">
        <span>
          Qty <b>{m.quantity}</b>
        </span>
        <span>
          Batch <b>{m.batch || "—"}</b>
        </span>
        <span>
          {m.category}
        </span>
      </div>

      <div className="dest-row">
        {m.destinations?.length ? (
          m.destinations.map((d) => (
            <span key={d} className={`chip ${DEST_CLASS[d] || "chip-plain"}`}>
              {d === "Government" ? "Govt." : d}
            </span>
          ))
        ) : (
          <span className="chip chip-plain">Unassigned</span>
        )}
      </div>

      {showActions ? (
        <div className="med-actions">
          <button className="btn btn-outline btn-sm" onClick={() => onOpen?.(m)}>
            Details
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate(`/request?medicine=${m.id}`)}>
            Request
          </button>
        </div>
      ) : null}
    </article>
  );
}

export function MedicineDetail({ medicine, onClose }) {
  const navigate = useNavigate();
  if (!medicine) return null;
  const m = medicine;
  return (
    <Modal open onClose={onClose} title="Medicine details" wide>
      <div className="detail-head">
        <span className="med-ico">
          <Icon name="pill" size={26} />
        </span>
        <div>
          <h3>
            {m.name} {m.strength}
          </h3>
          <p>
            {m.generic} · {m.form} · {m.category}
          </p>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <Ring value={Math.min(100, Math.round((m.daysLeft / 365) * 100))} label={m.daysLeft} sub="days left" />
        </div>
      </div>

      <div className="kv-grid">
        <div className="kv"><span>Batch number</span><b>{m.batch || "—"}</b></div>
        <div className="kv"><span>Expiry date</span><b>{formatDate(m.expiry, { day: "numeric", month: "short", year: "numeric" })}</b></div>
        <div className="kv"><span>Available quantity</span><b>{m.quantity} units</b></div>
        <div className="kv"><span>Donated by</span><b>{m.donor || "—"}</b></div>
        <div className="kv"><span>Donor type</span><b>{m.donorType || "—"}</b></div>
        <div className="kv"><span>Storage condition</span><b>{m.condition || "—"}</b></div>
        <div className="kv"><span>Pickup location</span><b>{m.location || "—"}</b></div>
        <div className="kv"><span>Routed to</span><b>{m.destinations?.join(" · ") || "—"}</b></div>
      </div>

      <div className="detail-note">{m.description}</div>

      <div className="dest-row" style={{ marginTop: 14 }}>
        {m.destinations?.map((d) => (
          <span key={d} className={`chip ${DEST_CLASS[d] || "chip-plain"}`}>
            {d === "Government" ? "Government hospital" : d === "NGO" ? "NGO partner" : "Patient"}
          </span>
        ))}
      </div>

      <div className="form-actions" style={{ marginTop: 20 }}>
        <button className="btn btn-primary" onClick={() => navigate(`/request?medicine=${m.id}`)}>
          <Icon name="clipboard" size={16} /> Request this medicine
        </button>
        <Link className="btn btn-outline" to="/donate" onClick={onClose}>
          Donate similar medicine
        </Link>
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>
        Prescription-only medicine is dispensed only after a pharmacist verifies the prescription.
        MedShare never sells medicine.
      </p>
    </Modal>
  );
}
