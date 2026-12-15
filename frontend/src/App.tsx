import { Suspense, lazy } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { GuestOnly, RequireAdmin, RequireAuth } from "./components/Guards";
import Home from "./pages/Home";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Assistant = lazy(() => import("./pages/Assistant"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminExercises = lazy(() => import("./pages/admin/AdminExercises"));
const AdminRoutines = lazy(() => import("./pages/admin/AdminRoutines"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));

function PageFallback() {
  return (
    <div className="stack" aria-busy="true">
      <div className="skeleton skeleton-title" />
      <div className="grid">
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="empty-state card">
      <h2>Página no encontrada</h2>
      <p className="muted">La ruta a la que intentaste acceder no existe o fue movida.</p>
      <Link to="/" className="btn">Volver al inicio</Link>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route element={<GuestOnly />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route path="assistant" element={<Assistant />} />
          </Route>
          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminExercises />} />
              <Route path="routines" element={<AdminRoutines />} />
              <Route path="users" element={<AdminUsers />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
