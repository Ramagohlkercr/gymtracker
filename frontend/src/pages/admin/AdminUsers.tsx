import { useCallback, useEffect, useState } from "react";
import { authClient } from "../../app/authClient";
import { useAppSelector } from "../../app/store";

interface U { id: string; name: string; email: string; role?: string | null; banned?: boolean | null }
interface S { token: string; userAgent?: string | null; ipAddress?: string | null; expiresAt: string | Date }

// Panel de sesiones y permisos: lista usuarios, cambia roles y revoca sesiones.
export default function AdminUsers() {
  const me = useAppSelector((s) => s.auth.user);
  const [users, setUsers] = useState<U[]>([]);
  const [selected, setSelected] = useState<U | null>(null);
  const [sessions, setSessions] = useState<S[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await authClient.admin.listUsers({ query: { limit: 100 } });
    if (error) return setError(error.message ?? "Error al listar usuarios");
    setUsers(data.users as U[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const setRole = async (u: U, role: "user" | "admin") => {
    const { error } = await authClient.admin.setRole({ userId: u.id, role });
    if (error) setError(error.message ?? "No se pudo cambiar el rol");
    await load();
  };

  const showSessions = async (u: U) => {
    setSelected(u);
    const { data, error } = await authClient.admin.listUserSessions({ userId: u.id });
    if (error) return setError(error.message ?? "Error al listar sesiones");
    setSessions(data.sessions as S[]);
  };

  const revoke = async (token: string) => {
    await authClient.admin.revokeUserSession({ sessionToken: token });
    if (selected) await showSessions(selected);
  };
  const revokeAll = async (u: U) => {
    await authClient.admin.revokeUserSessions({ userId: u.id });
    await showSessions(u);
  };

  return (
    <>
      <h2>Usuarios y sesiones</h2>
      {error && <p className="error">{error}</p>}
      <table>
        <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th></th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.email}</td>
              <td>
                <select value={u.role ?? "user"} disabled={u.id === me?.id} onChange={(e) => setRole(u, e.target.value as "user" | "admin")}>
                  <option>user</option><option>admin</option>
                </select>
              </td>
              <td><button className="btn secondary" onClick={() => showSessions(u)}>Ver sesiones</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {selected && (
        <div className="card">
          <div className="row between">
            <h3>Sesiones de {selected.name}</h3>
            <button className="btn danger" onClick={() => revokeAll(selected)}>Revocar todas</button>
          </div>
          {sessions.length === 0 && <p className="muted">Sin sesiones activas.</p>}
          {sessions.map((s) => (
            <div className="row between" key={s.token}>
              <span>{s.userAgent?.slice(0, 60) ?? "Dispositivo desconocido"} · {s.ipAddress ?? "IP s/d"} · vence {new Date(s.expiresAt).toLocaleString()}</span>
              <button className="btn danger" onClick={() => revoke(s.token)}>Revocar</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
