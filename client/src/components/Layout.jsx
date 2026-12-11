import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Icon, initials, Logo } from "../ui";

const NAV = [
  ["/medicines", "Medicines"],
  ["/donate", "Donate"],
  ["/request", "Request"],
  ["/patients", "Patients"],
  ["/volunteers", "Volunteers"],
  ["/rewards", "Rewards"],
  ["/consultation", "Consultation"],
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [announce, setAnnounce] = useState(true);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setNavOpen(false);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  useEffect(() => {
    document.body.classList.toggle("nav-locked", navOpen);
    if (!navOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("nav-locked");
    };
  }, [navOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  const handleNavClick = (event) => {
    if (event.target.closest("a")) {
      setNavOpen(false);
      setMenuOpen(false);
    }
  };

  return (
    <>
      {announce ? (
        <div className="announce">
          <div className="announce-inner">
            <Icon name="shield" size={15} />
            <span>
              <strong>Medicine safety first.</strong> Every donation is screened for at least 90 days
              of shelf life before it reaches a patient.
            </span>
          </div>
          <button className="announce-close" onClick={() => setAnnounce(false)} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      ) : null}

      <header className="site-header">
        <div className="container nav-wrap">
          <Link to="/" aria-label="MedShare home">
            <Logo />
          </Link>

          <nav className={`nav${navOpen ? " open" : ""}`} aria-label="Main navigation" onClick={handleNavClick}>
            <div className="drawer-head">
              <span className="drawer-title">Menu</span>
              <button
                type="button"
                className="drawer-close"
                aria-label="Close menu"
                onClick={() => setNavOpen(false)}
              >
                <Icon name="close" size={19} />
              </button>
            </div>
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "active" : "")}>
                {label}
              </NavLink>
            ))}
            <div className="nav-actions">
              {user ? (
                <div className="user-chip" ref={menuRef}>
                  <button onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen}>
                    <span className="avatar green">{initials(user.name)}</span>
                    <span className="user-name">{user.name.split(" ")[0]}</span>
                    <Icon name="chevron" size={14} />
                  </button>
                  {menuOpen ? (
                    <div className="menu">
                      <div className="menu-head">
                        <b>{user.name}</b>
                        <span>{user.email}</span>
                      </div>
                      <Link to="/account">
                        <Icon name="grid" size={16} /> My dashboard
                      </Link>
                      <Link to="/patients">
                        <Icon name="heartPulse" size={16} /> Patient records
                      </Link>
                      <Link to="/rewards">
                        <Icon name="gift" size={16} /> Rewards wallet
                      </Link>
                      <button onClick={handleLogout}>
                        <Icon name="logout" size={16} /> Sign out
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <>
                  <Link className="btn btn-outline btn-sm" to="/login">
                    Sign in
                  </Link>
                  <Link className="btn btn-primary btn-sm" to="/login?mode=register">
                    <Icon name="heart" size={15} /> Join MedShare
                  </Link>
                </>
              )}
            </div>
          </nav>

          <button
            className="nav-toggle"
            aria-label={navOpen ? "Close menu" : "Open menu"}
            aria-expanded={navOpen}
            onClick={() => setNavOpen((v) => !v)}
          >
            <Icon name={navOpen ? "close" : "menu"} size={20} />
          </button>
        </div>
      </header>
      <div
        className={`nav-backdrop${navOpen ? " show" : ""}`}
        onClick={() => setNavOpen(false)}
        aria-hidden="true"
      />

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand">
              <Link to="/" aria-label="MedShare home">
                <Logo light />
              </Link>
              <p>
                A verified medicine-sharing network connecting surplus, in-date medicines with NGOs,
                government hospitals and patients who need them — before expiry, never after.
              </p>
              <div className="footer-social">
                <a href="#top" aria-label="Website"><Icon name="globe" size={16} /></a>
                <a href="mailto:hello@medshare.org" aria-label="Email"><Icon name="mail" size={16} /></a>
                <a href="#top" aria-label="Community"><Icon name="users" size={16} /></a>
                <a href="tel:+912040001200" aria-label="Phone"><Icon name="phone" size={16} /></a>
              </div>
            </div>
            <div className="footer-col">
              <h2>Platform</h2>
              <Link to="/medicines">Medicine inventory</Link>
              <Link to="/donate">Donate medicine</Link>
              <Link to="/request">Request medicine</Link>
              <Link to="/patients">Patient records</Link>
            </div>
            <div className="footer-col">
              <h2>Community</h2>
              <Link to="/volunteers">Become a volunteer</Link>
              <Link to="/rewards">Rewards &amp; badges</Link>
              <Link to="/consultation">Book consultation</Link>
              <Link to="/#safety">Safety standards</Link>
            </div>
            <div className="footer-col">
              <h2>Contact</h2>
              <span>MedShare Foundation</span>
              <span>FC Road, Pune 411005</span>
              <span>hello@medshare.org</span>
              <span>+91 20 4000 1200</span>
            </div>
          </div>
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} MedShare Foundation. A demonstration platform for responsible medicine redistribution.</p>
            <div className="safety">
              <Icon name="shield" size={14} />
              <span>Pharmacist-supervised · React + Node + MySQL</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
