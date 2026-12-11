import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { MedCard, MedicineDetail } from "../components/Medicine";
import { Counter, Icon } from "../ui";

const TRUST = [
  ["building", "Sahyog Hospitals"],
  ["heart", "Nurture Foundation"],
  ["plus", "District Health Office"],
  ["sparkle", "Aarogya Pharmacies"],
  ["home", "CityCare CSR"],
];

const STEPS = [
  ["01", "package", "List the donation", "A pharmacy, hospital or family adds medicine details, batch number and expiry date."],
  ["02", "shield", "Pharmacist verification", "Seals, storage, batch and a minimum 90-day shelf life are checked before listing."],
  ["03", "users", "Match the need", "Stock is allocated to NGOs, government hospitals and verified patient requests."],
  ["04", "truck", "Deliver & track care", "Volunteers deliver, patients are tracked, and donors earn points for every verified gift."],
];

export default function Home() {
  const { user, wallet } = useAuth();
  const [stats, setStats] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([api.get("/stats"), api.get("/medicines?sort=expiry")])
      .then(([s, m]) => {
        if (!alive) return;
        setStats(s.stats);
        setMedicines(m.medicines);
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const expiring = medicines.filter((m) => m.expiringSoon).slice(0, 3);
  const featured = medicines.slice(0, 3);
  const points = wallet?.points ?? 0;

  return (
    <>
      {/* ---------------------------------------------------------------- hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy rise">
            <div className="hero-badge">
              <b>Verified</b> medicine redistribution network
            </div>
            <h1 className="hero-title">
              Give medicine a <em>second chance.</em>
              <br />
              Give patients a first chance.
            </h1>
            <p className="hero-lead">
              Millions of in-date medicines are discarded every year while patients go without.
              MedShare routes safe, surplus medicine to NGOs, government hospitals and families —
              before the expiry date, never after.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" to={user ? "/donate" : "/login?mode=register"}>
                <Icon name="heart" size={17} /> Donate medicines
              </Link>
              <Link className="btn btn-light btn-lg" to="/medicines">
                Browse inventory
              </Link>
            </div>
            <div className="hero-proof">
              <div className="avatars" aria-hidden="true">
                <span>AS</span>
                <span>IQ</span>
                <span>LD</span>
                <span>+9k</span>
              </div>
              <p>
                <b>6,200+ patients</b> supported through 86 verified NGO and hospital partners.
              </p>
            </div>
          </div>

          <div className="hero-visual rise d2">
            <div className="med-card">
              <div className="art-top">
                <span className="chip chip-green">Incoming donation</span>
                <span className="live">
                  <i /> Live
                </span>
              </div>
              <div className="art-med">
                <span className="pill-ico">
                  <Icon name="pill" size={24} />
                </span>
                <div>
                  <strong>Metformin SR 500 mg</strong>
                  <span>180 tablets · Batch MET-24A</span>
                </div>
              </div>
              <div className="art-expiry">
                <div className="ring" style={{ "--p": 83 }}>
                  <div>
                    <b>150</b>
                    <small>days left</small>
                  </div>
                </div>
                <div>
                  <strong>Safety window verified</strong>
                  <em>Minimum 90 days of shelf life</em>
                  <span className="chip chip-green">Pharmacist checked</span>
                </div>
              </div>
              <div className="art-flow">
                <span className="node">Donor</span>
                <Icon name="arrow" size={13} />
                <span className="node">Screened</span>
                <Icon name="arrow" size={13} />
                <div className="art-dests">
                  <span>NGO</span>
                  <span>Govt.</span>
                  <span>Patient</span>
                </div>
              </div>
            </div>
            <div className="art-float a">
              <Icon name="sparkle" size={18} />
              <div>
                +90 pts<small>reward credited</small>
              </div>
            </div>
            <div className="art-float b">
              <Icon name="shield" size={18} />
              <span>Pharmacist verified</span>
            </div>
            <span className="hero-note">Every listing is audited · No medicine is ever sold</span>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- trust */}
      <div className="trust">
        <div className="container trust-inner">
          <span className="trust-label">Working with</span>
          <div className="trust-logos">
            {TRUST.map(([icon, name]) => (
              <span className="trust-logo" key={name}>
                <Icon name={icon} size={19} />
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------------- stats */}
      <section className="stats-band">
        <div className="container">
          <div className="stats-grid">
            <div className="stat">
              <b><Counter value={stats?.listings ?? 0} /></b>
              <span>Medicines available</span>
              <i>{stats?.soon ?? 0} expiring within 90 days</i>
            </div>
            <div className="stat">
              <b><Counter value={stats?.units ?? 0} /></b>
              <span>Units in inventory</span>
              <i>Free of cost, always</i>
            </div>
            <div className="stat">
              <b><Counter value={stats?.patients ?? 0} /></b>
              <span>Patients tracked</span>
              <i>{stats?.volunteers ?? 0} volunteers supporting care</i>
            </div>
            <div className="stat">
              <b><Counter value={stats?.points ?? 0} /></b>
              <span>Care points earned</span>
              <i>{stats?.consultations ?? 0} consultations booked</i>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- how it works */}
      <section className="section" id="how">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow no-line">The MedShare loop</span>
            <h2>
              From surplus shelf to <em>someone&apos;s hand.</em>
            </h2>
            <p>
              A pharmacist-supervised chain of custody keeps every strip traceable from the donor to
              the patient.
            </p>
          </div>
          <div className="steps">
            {STEPS.map(([num, icon, title, text], i) => (
              <div className={`step rise d${i + 1}`} key={num}>
                <span className="step-num">{num}</span>
                <span className="step-ico">
                  <Icon name={icon} size={22} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- expiring soon */}
      <section className="section tight" style={{ background: "var(--mint-2)", borderBlock: "1px solid var(--line)" }}>
        <div className="container">
          <div className="between wrap" style={{ marginBottom: 26 }}>
            <div className="section-head" style={{ marginBottom: 0, maxWidth: 560 }}>
              <span className="eyebrow">Priority dispatch</span>
              <h2 style={{ fontSize: "clamp(1.7rem,3vw,2.3rem)", marginBottom: 8 }}>
                Expiring soon. <em>Needed sooner.</em>
              </h2>
              <p style={{ fontSize: "0.9rem" }}>
                Short-dated stock is matched first. Request before it is lost to the incinerator.
              </p>
            </div>
            <Link className="link-arrow" to="/medicines">
              Browse all medicines <Icon name="arrow" size={15} />
            </Link>
          </div>
          {loading ? (
            <div className="skeleton-grid">
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          ) : expiring.length ? (
            <div className="med-grid">
              {expiring.map((m) => (
                <MedCard key={m.id} medicine={m} onOpen={setSelected} />
              ))}
            </div>
          ) : (
            <div className="card card-pad" style={{ color: "var(--muted)", fontSize: ".86rem" }}>
              No short-dated stock right now. Everything in the inventory has a comfortable shelf life.
            </div>
          )}
        </div>
      </section>

      {/* ---------------------------------------------------------- distribution */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Where it goes</span>
            <h2>
              One donation. <em>Three safety nets.</em>
            </h2>
            <p>
              You choose the route, or let our allocation team send each medicine where it is needed
              most.
            </p>
          </div>
          <div className="dist-grid">
            <article className="dist-card dist-ngo">
              <div className="dist-icon"><Icon name="users" size={22} /></div>
              <h3>NGO &amp; community clinics</h3>
              <p>86 verified partners run mobile clinics, shelters and chronic-care camps in underserved neighbourhoods.</p>
              <div className="dist-bar">
                <div className="bar-label"><span>Share of stock</span><span>52%</span></div>
                <div className="bar"><span style={{ width: "52%" }} /></div>
              </div>
            </article>
            <article className="dist-card dist-gov">
              <div className="dist-icon"><Icon name="building" size={22} /></div>
              <h3>Government hospitals</h3>
              <p>Formal MoUs with 24 district hospitals feed public wards, PHCs and emergency departments.</p>
              <div className="dist-bar">
                <div className="bar-label"><span>Share of stock</span><span>28%</span></div>
                <div className="bar"><span style={{ width: "28%" }} /></div>
              </div>
            </article>
            <article className="dist-card dist-patient">
              <div className="dist-icon"><Icon name="heartPulse" size={22} /></div>
              <h3>Patients &amp; caregivers</h3>
              <p>Verified patient requests are filled free of cost, with prescription checks and delivery support.</p>
              <div className="dist-bar">
                <div className="bar-label"><span>Share of stock</span><span>20%</span></div>
                <div className="bar"><span style={{ width: "20%" }} /></div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------- tracking + rewards */}
      <section className="section" style={{ background: "#fff", borderBlock: "1px solid var(--line)" }}>
        <div className="container split">
          <div>
            <span className="eyebrow">Continuity of care</span>
            <h2 style={{ fontSize: "clamp(1.9rem,3.6vw,2.8rem)", margin: "14px 0 16px" }}>
              A record that follows the patient, <em>not the paperwork.</em>
            </h2>
            <p className="muted" style={{ fontSize: "0.95rem" }}>
              Medicines only work when they are taken. MedShare keeps a simple, consented care record
              — medicines, refill dates, adherence and the volunteer who checks in.
            </p>
            <ul className="side-list" style={{ marginTop: 22 }}>
              <li><Icon name="check" size={18} /><span><b>Refill alerts</b> before a patient runs out, not after.</span></li>
              <li><Icon name="check" size={18} /><span><b>Adherence tracking</b> with a single tap when a dose is taken.</span></li>
              <li><Icon name="check" size={18} /><span><b>Volunteer follow-up</b> for patients living alone or far from care.</span></li>
              <li><Icon name="check" size={18} /><span><b>Consent-first</b> — records stay private and can be deleted anytime.</span></li>
            </ul>
            <div className="flex" style={{ marginTop: 26 }}>
              <Link className="btn btn-primary" to={user ? "/patients" : "/login?mode=register"}>
                Open patient records
              </Link>
              <Link className="btn btn-outline" to="/volunteers">
                Volunteer as a caregiver
              </Link>
            </div>
          </div>

          <div className="feature-panel rise d2">
            <div className="record-head">
              <div className="record-user">
                <span className="record-avatar">AS</span>
                <div>
                  <b>Anita Sharma</b>
                  <span>PT-1001 · Type 2 Diabetes</span>
                </div>
              </div>
              <span className="chip chip-green">Stable</span>
            </div>
            <div className="adherence">
              <div className="ring" style={{ "--p": 82 }}>
                <div>
                  <b>82%</b>
                  <small>adherence</small>
                </div>
              </div>
              <div style={{ width: "100%" }}>
                <div className="between" style={{ marginBottom: 8 }}>
                  <b className="small" style={{ color: "var(--ink)" }}>Doses logged · last 7 days</b>
                  <span className="small muted">5 of 7</span>
                </div>
                <div className="bars">
                  <span style={{ height: "55%" }} />
                  <span className="hot" style={{ height: "90%" }} />
                  <span className="hot" style={{ height: "75%" }} />
                  <span style={{ height: "40%" }} />
                  <span className="hot" style={{ height: "100%" }} />
                  <span className="hot" style={{ height: "70%" }} />
                  <span className="hot" style={{ height: "85%" }} />
                </div>
                <div className="bars-label">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}
                </div>
              </div>
            </div>
            <div className="schedule">
              <div className="schedule-row"><span className="dot" style={{ background: "var(--brand)" }} /><b>Metformin SR 500 mg</b><span className="chip chip-plain">2× daily</span><span className="chip chip-green">In stock</span></div>
              <div className="schedule-row"><span className="dot" style={{ background: "var(--gold)" }} /><b>Vitamin D3 60,000 IU</b><span className="chip chip-plain">Weekly</span><span className="chip chip-amber">Refill in 7d</span></div>
              <div className="schedule-row"><span className="dot" style={{ background: "var(--line-strong)" }} /><b>Next volunteer visit</b><span className="chip chip-plain">Sat, 11:00</span><span className="chip chip-blue">Rahul K.</span></div>
            </div>
            <div className="between" style={{ marginTop: 16 }}>
              <span className="small muted">Last visit 8 days ago</span>
              <Link className="link-arrow" to={user ? "/patients" : "/login"}>
                View full record <Icon name="arrow" size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- rewards + consult */}
      <section className="section">
        <div className="container grid-2">
          <article className="card card-pad rise d1" style={{ display: "flex", flexDirection: "column" }}>
            <span className="eyebrow">Goodness, rewarded</span>
            <h2 style={{ fontSize: "1.85rem", margin: "12px 0 10px" }}>
              Every act of care
              <br />
              earns <em>points.</em>
            </h2>
            <p className="small muted" style={{ maxWidth: "42ch" }}>
              Donate medicine, volunteer a shift, reuse a consultation or log a dose. Redeem points
              for health checks, first-aid kits or donate them to the patient fund.
            </p>
            <div className="flex flex-wrap" style={{ gap: 8, margin: "20px 0 24px" }}>
              <span className="chip chip-plain">🌱 First donor</span>
              <span className="chip chip-plain">🏆 Community champion</span>
              <span className="chip chip-plain">❄️ Cold-chain hero</span>
            </div>
            <div className="between" style={{ marginTop: "auto", padding: "16px 18px", background: "var(--mint-2)", borderRadius: 14 }}>
              <div>
                <span className="small muted">Your balance</span>
                <div style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", lineHeight: 1, color: "var(--ink)" }}>
                  {points.toLocaleString("en-IN")} <span className="small" style={{ fontFamily: "var(--font)", color: "var(--muted)" }}>pts</span>
                </div>
              </div>
              <Link className="btn btn-primary btn-sm" to={user ? "/rewards" : "/login"}>
                Open rewards
              </Link>
            </div>
          </article>

          <article className="card card-pad rise d2" style={{ display: "flex", flexDirection: "column", background: "linear-gradient(150deg,#fff,#f3fbf7)" }}>
            <span className="eyebrow">Care beyond medicine</span>
            <h2 style={{ fontSize: "1.85rem", margin: "12px 0 10px" }}>
              Free consultations with <em>verified doctors.</em>
            </h2>
            <p className="small muted" style={{ maxWidth: "42ch" }}>
              Patients receiving medicines can speak to a general physician, cardiologist,
              paediatrician or counsellor — by video, phone or in person.
            </p>
            <div className="schedule" style={{ margin: "18px 0 22px" }}>
              <div className="schedule-row" style={{ background: "#fff" }}>
                <span className="avatar" style={{ width: 30, height: 30, fontSize: ".6rem" }}>MJ</span>
                <b>Dr. Meera Joshi</b>
                <span className="chip chip-plain">General Physician</span>
                <span className="chip chip-green">Today</span>
              </div>
              <div className="schedule-row" style={{ background: "#fff" }}>
                <span className="avatar gold" style={{ width: 30, height: 30, fontSize: ".6rem" }}>AK</span>
                <b>Dr. Ayesha Khan</b>
                <span className="chip chip-plain">Paediatrician</span>
                <span className="chip chip-green">Today</span>
              </div>
            </div>
            <div className="flex" style={{ marginTop: "auto" }}>
              <Link className="btn btn-primary" to="/consultation">
                Book a consultation
              </Link>
              <span className="small muted">Free · 30 minutes</span>
            </div>
          </article>
        </div>
      </section>

      {/* ---------------------------------------------------------------- safety */}
      <section className="section" id="safety" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="safety-panel">
            <div>
              <span className="eyebrow on-dark">The MedShare promise</span>
              <h2>
                Safe by design.
                <br />
                <em className="grad-text">Never a shortcut.</em>
              </h2>
              <p>
                Redistribution only works if it is safer than doing nothing. Our screening protocol
                is built with practising pharmacists and reviewed every quarter.
              </p>
              <div className="flex flex-wrap" style={{ gap: 20, marginTop: 28 }}>
                <div className="mini-stat"><b style={{ color: "#fff" }}><Counter value={90} />+</b><span style={{ color: "#8fbdb2" }}>days minimum shelf life</span></div>
                <div className="mini-stat"><b style={{ color: "#fff" }}><Counter value={100} />%</b><span style={{ color: "#8fbdb2" }}>pharmacist verified</span></div>
                <div className="mini-stat"><b style={{ color: "#fff" }}>₹<Counter value={0} /></b><span style={{ color: "#8fbdb2" }}>cost to patients</span></div>
              </div>
            </div>
            <div className="safety-list">
              {[
                ["90-day shelf-life rule", "Anything closer to expiry is diverted to safe disposal, not patients."],
                ["Seal & batch verification", "Original strips, intact packaging and traceable batch numbers only."],
                ["Cold-chain monitoring", "Insulin and temperature-sensitive stock travel in validated boxes."],
                ["Prescription checks", "Prescription-only medicine is never handed over without verification."],
              ].map(([title, text]) => (
                <div className="safety-item" key={title}>
                  <span className="tick"><Icon name="check" size={15} /></span>
                  <div>
                    <b>{title}</b>
                    <span>{text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- featured */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="between wrap" style={{ marginBottom: 26 }}>
            <div className="section-head" style={{ marginBottom: 0 }}>
              <span className="eyebrow">Available now</span>
              <h2 style={{ fontSize: "clamp(1.7rem,3vw,2.3rem)", marginBottom: 6 }}>
                Medicines looking for a <em>home.</em>
              </h2>
            </div>
            <Link className="link-arrow" to="/medicines">
              See the full inventory <Icon name="arrow" size={15} />
            </Link>
          </div>
          {loading ? (
            <div className="skeleton-grid">
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          ) : (
            <div className="med-grid">
              {featured.map((m) => (
                <MedCard key={m.id} medicine={m} onOpen={setSelected} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------- CTA */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div>
              <span className="eyebrow on-dark">Start today</span>
              <h2>Your shelf can save a life this week.</h2>
              <p>
                Donate in under two minutes. We handle verification, pickup and delivery to a
                verified partner.
              </p>
            </div>
            <div className="cta-actions">
              <Link className="btn btn-light btn-lg" to={user ? "/donate" : "/login?mode=register"}>
                Donate medicines
              </Link>
              <Link className="btn btn-outline btn-lg" to="/request" style={{ color: "#fff", borderColor: "rgba(255,255,255,.35)" }}>
                Request medicine
              </Link>
            </div>
          </div>
        </div>
      </section>

      <MedicineDetail medicine={selected} onClose={() => setSelected(null)} />
    </>
  );
}
