import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/store";
import { signOut } from "../features/authSlice";

export function Layout() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const logout = async () => {
    await dispatch(signOut());
    navigate("/", { replace: true });
  };

  return (
    <>
      <header className="nav">
        <Link to="/" className="brand">🏋️ GymTracker</Link>
        <nav className="row">
          <NavLink to="/">Inicio</NavLink>
          {user && <NavLink to="/assistant">Asistente</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin">Administración</NavLink>}
          {user ? (
            <>
              <span className="muted">{user.name} ({user.role ?? "user"})</span>
              <button className="btn secondary" onClick={logout}>Cerrar sesión</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Ingresar</NavLink>
              <NavLink to="/register">Registrarse</NavLink>
            </>
          )}
        </nav>
      </header>
      <main className="container"><Outlet /></main>
    </>
  );
}
