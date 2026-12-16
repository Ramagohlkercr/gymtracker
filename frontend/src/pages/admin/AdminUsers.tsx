import { useCallback, useEffect, useMemo, useState } from "react";
import { authErrorMessage } from "../../app/api";
import { authClient } from "../../app/authClient";
import { useAppDispatch, useAppSelector } from "../../app/store";
import { ConfirmModal } from "../../components/ConfirmModal";
import { TableSkeleton } from "../../components/Skeletons";
import { pushToast } from "../../features/toastSlice";

interface U { id: string; name: string; email: string; role?: string | null; banned?: boolean | null }
interface S { token: string; userAgent?: string | null; ipAddress?: string | null; expiresAt: string | Date }

// Panel de sesiones y permisos: lista usuarios, cambia roles y revoca sesiones.
export default function AdminUsers() {
  const me = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();

  const [users, setUsers] = useState<U[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | "admin" | "user">("");
  const [selected, setSelected] = useState<U | null>(null);
  const [sessions, setSessions] = useState<S[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, error } = await authClient.admin.listUsers({ query: { limit: 100 } });
      if (error) return setError(authErrorMessage(error, "Error al listar usuarios"));
      setUsers(data.users as U[]);
    } catch {
      setError("No se pudo conectar con el servidor para listar usuarios");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const roleCounts = useMemo(() => {
    const admins = users.filter((u) => (u.role ?? "user") === "admin").length;
    return { admins, regular: users.length - admins };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const role = (u.role ?? "user") as "admin" | "user";
      if (roleFilter && role !== roleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter]);

  const setRole = async (u: U, role: "user" | "admin") => {
    setError("");
    try {
      const { error } = await authClient.admin.setRole({ userId: u.id, role });
      if (error) {
        const msg = authErrorMessage(error, "No se pudo cambiar el rol");
        setError(msg);
        return dispatch(pushToast(msg, "error"));
      }
      dispatch(pushToast(`Rol de ${u.name} actualizado a ${role}`));
      await load();
    } catch {
      dispatch(pushToast("Error de conexión al cambiar el rol", "error"));
    }
  };

  const showSessions = async (u: U) => {
    setSelected(u);
    setLoadingSessions(true);
    try {
      const { data, error } = await authClient.admin.listUserSessions({ userId: u.id });
      if (error) return setError(authErrorMessage(error, "Error al listar sesiones"));
      setSessions(data.sessions as S[]);
    } catch {
      setError("No se pudieron cargar las sesiones del usuario");
    } finally {
      setLoadingSessions(false);
    }
  };

  const revoke = async (token: string) => {
    try {
      const { error } = await authClient.admin.revokeUserSession({ sessionToken: token });
      if (error) return dispatch(pushToast(authErrorMessage(error, "No se pudo revocar la sesión"), "error"));
      dispatch(pushToast("Sesión revocada", "info"));
      if (selected) await showSessions(selected);
    } catch {
      dispatch(pushToast("Error de conexión al revocar la sesión", "error"));
    }
  };

  const revokeAll = async () => {
    if (!selected || revokingAll) return;
    setRevokingAll(true);
    try {
      const { error } = await authClient.admin.revokeUserSessions({ userId: selected.id });
      if (error) return dispatch(pushToast(authErrorMessage(error, "No se pudieron revocar las sesiones"), "error"));
      dispatch(pushToast(`Sesiones de ${selected.name} revocadas`, "info"));
      await showSessions(selected);
    } catch {
      dispatch(pushToast("Error de conexión al revocar las sesiones", "error"));
    } finally {
      setRevokingAll(false);
      setConfirmRevokeAll(false);
    }
  };

  return (
    <div className="stack">
      <div className="row between">
        <div className="row" style={{ gap: 8, alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>Usuarios y sesiones ({users.length})</h2>
          {!loading && (
            <span className="muted small">
              {roleCounts.admins} admin · {roleCounts.regular} user
            </span>
          )}
        </div>
        <button type="button" className="btn secondary sm" disabled={loading} onClick={() => void load()}>
          Actualizar
        </button>
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Buscar usuario por nombre o email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          style={{ width: "auto" }}
          aria-label="Filtrar por rol"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as "" | "admin" | "user")}
        >
          <option value="">Todos los roles</option>
          <option value="admin">Solo admin</option>
          <option value="user">Solo user</option>
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nombre</th><th>Email</th><th>Rol</th><th style={{ textAlign: "right" }}>Sesiones</th></tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong> {u.id === me?.id && <span className="badge neutral">Vos</span>}
                  </td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <select
                      style={{ width: "auto" }}
                      value={u.role ?? "user"}
                      disabled={u.id === me?.id}
                      onChange={(e) => void setRole(u, e.target.value as "user" | "admin")}
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>
                    <div className="row end">
                      <button type="button" className="btn secondary sm" onClick={() => void showSessions(u)}>
                        Ver sesiones
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr><td colSpan={4} className="muted">Sin usuarios que coincidan.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="card stack">
          <div className="row between">
            <div>
              <div className="row" style={{ gap: 8, alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>Sesiones de {selected.name}</h3>
                {!loadingSessions && (
                  <span className={`badge ${sessions.length > 0 ? "success" : "neutral"}`}>
                    {sessions.length} {sessions.length === 1 ? "activa" : "activas"}
                  </span>
                )}
              </div>
              <span className="muted small">{selected.email}</span>
            </div>
            <div className="row">
              <button type="button" className="btn secondary sm" disabled={loadingSessions} onClick={() => void showSessions(selected)}>
                Actualizar
              </button>
              {sessions.length > 0 && (
                <button type="button" className="btn danger sm" onClick={() => setConfirmRevokeAll(true)}>
                  Revocar todas
                </button>
              )}
              <button type="button" className="btn ghost sm" onClick={() => setSelected(null)}>Cerrar</button>
            </div>
          </div>
          {loadingSessions ? (
            <TableSkeleton rows={2} />
          ) : sessions.length === 0 ? (
            <p className="muted small">Sin sesiones activas.</p>
          ) : (
            <div className="stack-sm">
              {sessions.map((s) => (
                <div className="row between card" style={{ padding: 12 }} key={s.token}>
                  <span className="small">
                    {s.userAgent?.slice(0, 70) ?? "Dispositivo desconocido"} · {s.ipAddress ?? "IP s/d"} · vence{" "}
                    {new Date(s.expiresAt).toLocaleString()}
                  </span>
                  <button type="button" className="btn danger sm" onClick={() => void revoke(s.token)}>Revocar</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmRevokeAll}
        title="Revocar todas las sesiones"
        message={`¿Cerrar todas las sesiones activas de ${selected?.name}?`}
        confirmLabel="Revocar todas"
        busy={revokingAll}
        onCancel={() => setConfirmRevokeAll(false)}
        onConfirm={() => void revokeAll()}
      />
    </div>
  );
}
