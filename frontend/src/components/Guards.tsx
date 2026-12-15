import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../app/store";

// Sin sesión -> /login. Con sesión pero sin rol admin -> inicio.
export function RequireAuth() {
  const { user, status } = useAppSelector((s) => s.auth);
  const location = useLocation();
  if (status === "loading") return <p className="muted">Cargando…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user, status } = useAppSelector((s) => s.auth);
  const location = useLocation();
  if (status === "loading") return <p className="muted">Cargando…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}
