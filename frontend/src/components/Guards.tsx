import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../app/store";
import { CardGridSkeleton } from "./Skeletons";

// Sin sesión -> /login. Con sesión pero sin rol admin -> inicio.
export function GuestOnly() {
  const { user, status } = useAppSelector((s) => s.auth);
  if (status === "loading") return <CardGridSkeleton count={1} />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function RequireAuth() {
  const { user, status } = useAppSelector((s) => s.auth);
  const location = useLocation();
  if (status === "loading") return <CardGridSkeleton count={2} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user, status } = useAppSelector((s) => s.auth);
  const location = useLocation();
  if (status === "loading") return <CardGridSkeleton count={3} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}
