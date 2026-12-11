import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import { useAuth } from "./auth";
import { EmptyState, Spinner } from "./ui";
import Home from "./pages/Home";
import Medicines from "./pages/Medicines";
import Donate from "./pages/Donate";
import Request from "./pages/Request";
import Patients from "./pages/Patients";
import Volunteers from "./pages/Volunteers";
import Rewards from "./pages/Rewards";
import Consultation from "./pages/Consultation";
import Login from "./pages/Login";
import Account from "./pages/Account";

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="loading-block" style={{ minHeight: "50vh" }}>
        <Spinner dark />
        <span>Checking your session…</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function NotFound() {
  return (
    <section className="section">
      <div className="container narrow">
        <EmptyState
          icon="search"
          title="This page has moved on"
          action={
            <Link className="btn btn-primary" to="/">
              Back to MedShare
            </Link>
          }
        >
          The page you are looking for does not exist. Try the medicine inventory or the home page.
        </EmptyState>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="medicines" element={<Medicines />} />
        <Route path="donate" element={<RequireAuth><Donate /></RequireAuth>} />
        <Route path="request" element={<Request />} />
        <Route path="patients" element={<RequireAuth><Patients /></RequireAuth>} />
        <Route path="volunteers" element={<Volunteers />} />
        <Route path="rewards" element={<RequireAuth><Rewards /></RequireAuth>} />
        <Route path="consultation" element={<Consultation />} />
        <Route path="account" element={<RequireAuth><Account /></RequireAuth>} />
        <Route path="login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
