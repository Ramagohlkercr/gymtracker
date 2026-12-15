import { NavLink, Outlet } from "react-router-dom";

export default function AdminLayout() {
  return (
    <>
      <h1>Panel de administración</h1>
      <nav className="row tabs">
        <NavLink end to="/admin">Ejercicios</NavLink>
        <NavLink to="/admin/routines">Rutinas</NavLink>
        <NavLink to="/admin/users">Usuarios y sesiones</NavLink>
      </nav>
      <Outlet />
    </>
  );
}
