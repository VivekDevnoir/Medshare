import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import {
  EmptyState,
  Icon,
  InlineError,
  Modal,
  formatDate,
  useToast,
} from "../ui";

const EARN_IDEAS = [
  ["package", "Donate medicine", "Up to 200 pts per verified batch"],
  ["truck", "Volunteer a shift", "40 pts on joining · points per shift"],
  ["stethoscope", "Book a consultation", "25 pts each time"],
  ["heartPulse", "Log a care dose", "2 pts per dose logged"],
];

export default function Rewards() {
  const { user, wallet, setWallet, refresh } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [redeeming, setRedeeming] = useState(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("catalog");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/rewards");
      setData(res);
      setWallet(res.wallet);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [setWallet]);

  useEffect(() => {
    load();
  }, [load]);

  const points = data?.wallet?.points ?? wallet?.points ?? 0;
  const tier = data?.wallet?.tier ?? wallet?.tier;

  const redeem = async () => {
    if (!redeeming) return;
    setBusy(true);
    try {
      const res = await api.post("/rewards/redeem", { itemId: redeeming.id });
      setWallet(res.wallet);
      toast.push(res.message, "ok", "Reward redeemed");
      setRedeeming(null);
      await load();
      await refresh();
    } catch (err) {
      toast.push(err.message, "error", "Could not redeem");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Care points</span>
          <h1>Goodness, <em>rewarded.</em></h1>
          <p>
            Points are a thank-you, not a payment. Donate, volunteer, book a consultation or log a dose —
            then turn points into health checks, kits or meals for someone else.
          </p>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="wallet-hero">
            <span className="eyebrow on-dark">Your wallet</span>
            <h2>{user?.name?.split(" ")[0] || "Your"}&apos;s care balance</h2>
            <p>{tier ? `${tier.name} tier · ${tier.next ? `${tier.toNext} points to ${tier.next.name}` : "Top tier reached"}` : "Start earning today"}</p>

            <div className="wallet-points">
              <b>{Number(points).toLocaleString("en-IN")}</b>
              <span>points available</span>
            </div>

            {tier ? (
              <>
                <div className="tier-row">
                  <span>Tier progress</span>
                  <b>
                    {tier.progress}%{tier.next ? ` → ${tier.next.name}` : " · Legend"}
                  </b>
                </div>
                <div className="tier-bar">
                  <span style={{ width: `${tier.progress}%` }} />
                </div>
              </>
            ) : null}

            <div className="wallet-stats">
              <div>
                <span>Lifetime earned</span>
                <b>{Number(data?.wallet?.lifetime ?? 0).toLocaleString("en-IN")}</b>
              </div>
              <div>
                <span>Redeemed</span>
                <b>{Number(data?.wallet?.redeemed ?? 0).toLocaleString("en-IN")}</b>
              </div>
              <div>
                <span>Badges</span>
                <b>{data?.badges?.filter((b) => b.earned).length ?? 0}</b>
              </div>
              <div>
                <span>Rewards in catalog</span>
                <b>{data?.catalog?.length ?? 0}</b>
              </div>
            </div>
          </div>

          {error ? (
            <InlineError>{error}</InlineError>
          ) : null}

          <div className="reward-layout">
            <div>
              <div className="tabs" style={{ maxWidth: 360 }}>
                <button className={tab === "catalog" ? "active" : ""} onClick={() => setTab("catalog")}>
                  Reward catalog
                </button>
                <button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
                  Points history
                </button>
              </div>

              {loading ? (
                <div className="skeleton-grid">
                  <div className="skeleton" style={{ height: 210 }} />
                  <div className="skeleton" style={{ height: 210 }} />
                  <div className="skeleton" style={{ height: 210 }} />
                </div>
              ) : tab === "catalog" ? (
                data?.catalog?.length ? (
                  <div className="reward-grid">
                    {data.catalog.map((item) => (
                      <article className="reward-card" key={item.id}>
                        <div className={`reward-art ${item.artClass || ""}`}>{item.emoji}</div>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                        <div className="reward-foot">
                          <span className={`reward-cost${item.affordable ? "" : " short"}`}>
                            {item.cost} pts
                            {!item.affordable ? ` · ${item.shortfall} short` : ""}
                          </span>
                          <button
                            className="btn btn-primary btn-sm"
                            disabled={!item.affordable || item.stock === 0}
                            onClick={() => setRedeeming(item)}
                          >
                            {item.stock === 0 ? "Out of stock" : "Redeem"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon="gift" title="The catalog is being restocked">
                    Check back soon — new rewards are added every month.
                  </EmptyState>
                )
              ) : data?.ledger?.length ? (
                <div className="panel">
                  <div className="ledger">
                    {data.ledger.map((row) => (
                      <div className="ledger-row" key={row.id}>
                        <span className={`ledger-ico${row.type === "spend" ? " spend" : ""}`}>
                          <Icon name={row.type === "spend" ? "gift" : "sparkle"} size={14} />
                        </span>
                        <div className="ledger-main">
                          <b>{row.label}</b>
                          <span>{row.note} · {formatDate(row.date, { day: "numeric", month: "short", year: "numeric" })}</span>
                        </div>
                        <span className={`ledger-pts${row.points < 0 ? " spend" : ""}`}>
                          {row.points > 0 ? "+" : ""}{row.points}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState icon="activity" title="No points activity yet">
                  Donate a medicine or volunteer a shift to start your history.
                </EmptyState>
              )}
            </div>

            <aside className="sticky">
              <div className="aside-panel" style={{ marginBottom: 16 }}>
                <h3>Earn points</h3>
                <div className="rule-list">
                  {EARN_IDEAS.map(([icon, title, text]) => (
                    <div className="rule" key={title} style={{ alignItems: "center" }}>
                      <span className="step-ico" style={{ width: 32, height: 32, borderRadius: 9, margin: 0 }}>
                        <Icon name={icon} size={16} />
                      </span>
                      <span>
                        <b style={{ display: "block", color: "var(--ink)" }}>{title}</b>
                        <small className="muted">{text}</small>
                      </span>
                    </div>
                  ))}
                </div>
                <hr className="divider" />
                <div className="flex" style={{ gap: 8, flexWrap: "wrap" }}>
                  <Link className="btn btn-primary btn-sm" to="/donate">Donate</Link>
                  <Link className="btn btn-outline btn-sm" to="/volunteers">Volunteer</Link>
                  <Link className="btn btn-outline btn-sm" to="/consultation">Consult</Link>
                </div>
              </div>

              <div className="aside-panel">
                <h3>Badges</h3>
                <div className="badge-row" style={{ gridTemplateColumns: "repeat(2,1fr)" }}>
                  {(data?.badges || []).map((b) => (
                    <div key={b.id} className={`badge-item${b.earned ? "" : " locked"}`} title={b.description}>
                      <span className="b-ico">{b.emoji}</span>
                      <b>{b.name}</b>
                    </div>
                  ))}
                </div>
                {!data?.badges?.length && !loading ? <p className="small muted">Badges appear as you earn them.</p> : null}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Modal open={Boolean(redeeming)} onClose={() => setRedeeming(null)} title="Confirm redemption">
        {redeeming ? (
          <>
            <div className={`reward-art ${redeeming.artClass || ""}`} style={{ height: 110, fontSize: "2.6rem" }}>
              {redeeming.emoji}
            </div>
            <h2 style={{ fontFamily: "var(--font)", fontSize: "1.1rem", marginTop: 14 }}>{redeeming.name}</h2>
            <p className="small muted" style={{ marginTop: 6 }}>{redeeming.description}</p>
            <div className="receipt" style={{ margin: "16px 0" }}>
              <div className="receipt-row"><span>Cost</span><b>{redeeming.cost} pts</b></div>
              <div className="receipt-row"><span>Balance after</span><b>{Math.max(0, points - redeeming.cost)} pts</b></div>
              <div className="receipt-row"><span>Status</span><b>Available</b></div>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={redeem} disabled={busy}>
                {busy ? "Redeeming…" : `Redeem for ${redeeming.cost} pts`}
              </button>
              <button className="btn btn-outline" onClick={() => setRedeeming(null)}>Not now</button>
            </div>
          </>
        ) : null}
      </Modal>
    </>
  );
}
