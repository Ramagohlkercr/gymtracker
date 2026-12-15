import { NavLink, Outlet } from "react-router-dom";
import { useGetAdminStatsQuery } from "../../app/api";
import { API_URL } from "../../app/authClient";

const preloadRoutines = () => { void import("./AdminRoutines"); };
const preloadUsers = () => { void import("./AdminUsers"); };

export default function AdminLayout() {
  const { data: stats } = useGetAdminStatsQuery();

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h1 style={{ margin: "0 0 4px" }}>Panel de administración</h1>
          <p className="muted small">Gestioná ejercicios (baja lógica/física), rutinas, usuarios y sesiones activas.</p>
        </div>
        <a className="btn secondary sm" href={`${API_URL}/api/docs`} target="_blank" rel="noreferrer">
          Swagger API ↗
        </a>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-value">{stats?.exercisesActive ?? "—"}</div>
          <div className="kpi-label">Ejercicios activos</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{stats?.exercisesInactive ?? "—"}</div>
          <div className="kpi-label">Dados de baja</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{stats?.routinesTotal ?? "—"}</div>
          <div className="kpi-label">Rutinas totales</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{stats?.routinesFeatured ?? "—"}</div>
          <div className="kpi-label">Destacadas</div>
        </div>
      </div>

      <nav className="row tabs" aria-label="Secciones de administración">
        <NavLink end to="/admin">Ejercicios</NavLink>
        <NavLink to="/admin/routines" onMouseEnter={preloadRoutines} onFocus={preloadRoutines}>Rutinas</NavLink>
        <NavLink to="/admin/users" onMouseEnter={preloadUsers} onFocus={preloadUsers}>Usuarios y sesiones</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
