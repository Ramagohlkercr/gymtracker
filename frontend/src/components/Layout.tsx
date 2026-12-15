import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { API_URL } from "../app/authClient";
import { useAppDispatch, useAppSelector } from "../app/store";
import { signOut } from "../features/authSlice";
import { pushToast } from "../features/toastSlice";
import { ToastContainer } from "./ToastContainer";

const preloadAssistant = () => { void import("../pages/Assistant"); };
const preloadAdmin = () => {
  void import("../pages/admin/AdminLayout");
  void import("../pages/admin/AdminExercises");
};
const preloadLogin = () => { void import("../pages/Login"); };
const preloadRegister = () => { void import("../pages/Register"); };

export function Layout() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const logout = async () => {
    await dispatch(signOut());
    dispatch(pushToast("Sesión cerrada correctamente", "info"));
    navigate("/", { replace: true });
  };

  return (
    <>
      <header className="nav">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">GT</span>
          <span>GymTracker</span>
        </Link>
        <nav className="nav-links" aria-label="Navegación principal">
          <NavLink end to="/">Catálogo</NavLink>
          {user && (
            <NavLink to="/assistant" onMouseEnter={preloadAssistant} onFocus={preloadAssistant}>
              Asistente IA
            </NavLink>
          )}
          {user?.role === "admin" && (
            <NavLink to="/admin" onMouseEnter={preloadAdmin} onFocus={preloadAdmin}>
              Administración
            </NavLink>
          )}
          {user ? (
            <>
              <span className="user-pill">
                <span>{user.name}</span>
                <span className="role-tag">{user.role ?? "user"}</span>
              </span>
              <button type="button" className="btn secondary sm" onClick={logout}>Cerrar sesión</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onMouseEnter={preloadLogin} onFocus={preloadLogin}>Ingresar</NavLink>
              <NavLink to="/register" onMouseEnter={preloadRegister} onFocus={preloadRegister}>Registrarse</NavLink>
            </>
          )}
        </nav>
      </header>
      <main className="container"><Outlet /></main>
      <footer className="footer">
        GymTracker · UAI Metodologías y Desarrollos Web · Ramiro Gohlke &amp; Martin Enrique Pairetti ·{" "}
        <a href={`${API_URL}/api/docs`} target="_blank" rel="noreferrer">API Docs (Swagger)</a>
      </footer>
      <ToastContainer />
    </>
  );
}
