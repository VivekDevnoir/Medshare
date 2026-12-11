import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { MedCard, MedicineDetail } from "../components/Medicine";
import { EmptyState, Icon } from "../ui";

const SORTS = [
  ["expiry", "Expiry: soonest first"],
  ["newest", "Recently added"],
  ["name", "Name A–Z"],
  ["quantity", "Quantity: high to low"],
];

export default function Medicines() {
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("expiry");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category !== "All") params.set("category", category);
      params.set("sort", sort);
      api
        .get(`/medicines?${params.toString()}`)
        .then((data) => {
          if (!alive) return;
          setMedicines(data.medicines);
          setCategories(data.categories || []);
          setSummary(data.summary);
          setError("");
        })
        .catch((err) => alive && setError(err.message))
        .finally(() => alive && setLoading(false));
    }, 220);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query, category, sort, reload]);

  const categoryList = useMemo(() => ["All", ...categories], [categories]);

  return (
    <>
      <section className="page-hero">
        <div className="container between wrap">
          <div>
            <span className="eyebrow">Live inventory</span>
            <h1>Medicines looking for a <em>home.</em></h1>
            <p>
              Every listing has passed a pharmacist check, has an intact pack and at least 90 days of
              shelf life. Request what you need — never pay for medicine here.
            </p>
          </div>
          <Link className="btn btn-primary" to="/donate">
            <Icon name="heart" size={16} /> Donate medicine
          </Link>
        </div>
      </section>

      <section className="section tight">
        <div className="container">
          <div className="summary-chips">
            <span className="chip chip-green">{summary?.listings ?? medicines.length} live listings</span>
            <span className="chip chip-plain">{summary?.units ?? 0} units available</span>
            <span className="chip chip-amber">{summary?.soon ?? 0} expiring within 90 days</span>
            <span className="chip chip-blue">Free of cost</span>
          </div>

          <div className="toolbar">
            <div className="search">
              <Icon name="search" size={17} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, generic, batch, category or donor…"
                aria-label="Search medicines"
              />
            </div>
            <div className="seg" role="tablist" aria-label="Filter by category">
              {categoryList.map((c) => (
                <button
                  key={c}
                  className={category === c ? "active" : ""}
                  onClick={() => setCategory(c)}
                  role="tab"
                  aria-selected={category === c}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="select">
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort inventory">
                {SORTS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error ? (
            <div className="empty">
              <div className="empty-ico"><Icon name="alert" size={24} /></div>
              <b>We could not load the inventory</b>
              <p>{error}</p>
              <button className="btn btn-primary" onClick={() => setReload((r) => r + 1)}>Try again</button>
            </div>
          ) : loading ? (
            <div className="skeleton-grid">
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
              <div className="skeleton" />
            </div>
          ) : medicines.length ? (
            <div className="med-grid">
              {medicines.map((m) => (
                <MedCard key={m.id} medicine={m} onOpen={setSelected} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="search"
              title="No medicines match those filters"
              action={
                <button
                  className="btn btn-outline"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                  }}
                >
                  Clear filters
                </button>
              }
            >
              Try a different search term or category. New donations are added every day.
            </EmptyState>
          )}
        </div>
      </section>

      <MedicineDetail medicine={selected} onClose={() => setSelected(null)} />
    </>
  );
}
