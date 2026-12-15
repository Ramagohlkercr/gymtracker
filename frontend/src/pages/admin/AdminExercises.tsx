import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  errorMessage, useCreateExerciseMutation, useDeleteExerciseMutation, useGetExercisesQuery,
  useGetHealthQuery, useUpdateExerciseMutation, useUploadImageMutation,
} from "../../app/api";
import { useDebouncedValue } from "../../app/hooks";
import { useAppDispatch } from "../../app/store";
import { MUSCLE_GROUPS, type Exercise } from "../../app/types";
import { DifficultyMeter } from "../../components/DifficultyMeter";
import { Pagination } from "../../components/Pagination";
import { TableSkeleton } from "../../components/Skeletons";
import { pushToast } from "../../features/toastSlice";

const schema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  description: z.string().max(500, "Máximo 500 caracteres"),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  difficulty: z.number({ error: "Ingresá un número" }).int().min(1, "Mínimo 1").max(5, "Máximo 5"),
  requiresEquipment: z.boolean(),
  imageUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\/.+/.test(v), "Debe ser una URL http:// o https://"),
  active: z.boolean(),
});
type Form = z.infer<typeof schema>;
const empty: Form = { name: "", description: "", muscleGroup: "pecho", difficulty: 1, requiresEquipment: false, imageUrl: "", active: true };

export default function AdminExercises() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [search, setSearch] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const debouncedSearch = useDebouncedValue(search.trim(), 280);

  const { data, isLoading } = useGetExercisesQuery({
    page,
    limit,
    all: statusFilter === "all" ? true : undefined,
    active: statusFilter === "all" ? undefined : statusFilter === "active",
    search: debouncedSearch || undefined,
    muscleGroup: muscleGroup || undefined,
  });

  const { data: health } = useGetHealthQuery();
  const [create] = useCreateExerciseMutation();
  const [update] = useUpdateExerciseMutation();
  const [remove] = useDeleteExerciseMutation();
  const [upload, { isLoading: uploading }] = useUploadImageMutation();
  const dispatch = useAppDispatch();

  const [editing, setEditing] = useState<Exercise | "new" | null>(null);
  const [toDelete, setToDelete] = useState<Exercise | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: empty,
  });

  useEffect(() => {
    if (!editing && !toDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!isSubmitting) setEditing(null);
        if (!deleting) setToDelete(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, toDelete, isSubmitting, deleting]);

  const open = (e: Exercise | "new") => {
    setError("");
    setEditing(e);
    reset(
      e === "new"
        ? empty
        : {
            name: e.name,
            description: e.description,
            muscleGroup: e.muscleGroup,
            difficulty: e.difficulty,
            requiresEquipment: e.requiresEquipment,
            imageUrl: e.imageUrl,
            active: e.active,
          },
    );
  };

  const onSubmit = async (values: Form) => {
    setError("");
    try {
      if (editing === "new") {
        await create(values).unwrap();
        dispatch(pushToast(`Ejercicio "${values.name}" creado`));
      } else if (editing) {
        await update({ id: editing._id, body: values }).unwrap();
        dispatch(pushToast(`Ejercicio "${values.name}" actualizado`));
      }
      setEditing(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const reactivate = async (e: Exercise) => {
    try {
      await update({ id: e._id, body: { active: true } }).unwrap();
      dispatch(pushToast(`Ejercicio "${e.name}" reactivado`));
    } catch (err) {
      dispatch(pushToast(errorMessage(err), "error"));
    }
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    setError("");
    try {
      const { url } = await upload(file).unwrap();
      setValue("imageUrl", url, { shouldValidate: true });
      dispatch(pushToast("Imagen subida correctamente"));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const confirmDelete = async (hard: boolean) => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    try {
      await remove({ id: toDelete._id, hard }).unwrap();
      dispatch(pushToast(hard ? `"${toDelete.name}" eliminado definitivamente` : `"${toDelete.name}" dado de baja`, "info"));
      setToDelete(null);
    } catch (err) {
      dispatch(pushToast(errorMessage(err), "error"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="stack">
      <div className="row between">
        <h2 style={{ margin: 0 }}>Ejercicios ({data?.total ?? 0})</h2>
        <button type="button" className="btn" onClick={() => open("new")}>+ Nuevo ejercicio</button>
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Buscar por nombre…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select style={{ width: "auto" }} value={muscleGroup} onChange={(e) => { setMuscleGroup(e.target.value); setPage(1); }}>
          <option value="">Todos los grupos</option>
          {MUSCLE_GROUPS.map((m) => <option key={m}>{m}</option>)}
        </select>
        <select style={{ width: "auto" }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as "all" | "active" | "inactive"); setPage(1); }}>
          <option value="all">Todos los estados</option>
          <option value="active">Solo activos</option>
          <option value="inactive">Solo dados de baja</option>
        </select>
      </div>

      {error && !editing && <p className="error">{error}</p>}

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : data?.data.length === 0 ? (
        <div className="card empty-state">
          <p className="muted">No hay ejercicios para mostrar.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nombre</th><th>Grupo</th><th>Dificultad</th><th>Equipo</th><th>Estado</th><th style={{ textAlign: "right" }}>Acciones</th></tr>
            </thead>
            <tbody>
              {data?.data.map((e) => (
                <tr key={e._id} className={e.active ? "" : "inactive"}>
                  <td><strong>{e.name}</strong></td>
                  <td><span className="badge">{e.muscleGroup}</span></td>
                  <td><DifficultyMeter value={e.difficulty} /></td>
                  <td>{e.requiresEquipment ? "Sí" : "No"}</td>
                  <td>
                    <span className={`badge ${e.active ? "success" : "neutral"}`}>
                      {e.active ? "Activo" : "Dado de baja"}
                    </span>
                  </td>
                  <td>
                    <div className="row end">
                      {!e.active && (
                        <button type="button" className="btn secondary sm" onClick={() => void reactivate(e)}>
                          Reactivar
                        </button>
                      )}
                      <button type="button" className="btn secondary sm" onClick={() => open(e)}>Editar</button>
                      <button type="button" className="btn danger sm" onClick={() => setToDelete(e)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <Pagination
          page={data.page}
          pages={data.pages}
          total={data.total}
          limit={limit}
          limitOptions={[5, 8, 12, 20]}
          onChange={setPage}
          onLimitChange={(l) => { setLimit(l); setPage(1); }}
        />
      )}

      {editing && (
        <div className="overlay" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget && !isSubmitting) setEditing(null); }}>
          <form className="modal form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <h3>{editing === "new" ? "Nuevo ejercicio" : "Editar ejercicio"}</h3>
            <label>Nombre<input {...register("name")} /></label>
            {errors.name && <span className="error">{errors.name.message}</span>}

            <label>Descripción<textarea {...register("description")} /></label>
            {errors.description && <span className="error">{errors.description.message}</span>}

            <div className="row">
              <label style={{ flex: 1 }}>
                Grupo muscular
                <select {...register("muscleGroup")}>{MUSCLE_GROUPS.map((m) => <option key={m}>{m}</option>)}</select>
              </label>
              <label style={{ width: 140 }}>
                Dificultad (1-5)
                <input type="number" min={1} max={5} {...register("difficulty", { valueAsNumber: true })} />
              </label>
            </div>
            {errors.difficulty && <span className="error">{errors.difficulty.message}</span>}

            <div className="row">
              <label className="check"><input type="checkbox" {...register("requiresEquipment")} /> Requiere equipo</label>
              <label className="check"><input type="checkbox" {...register("active")} /> Activo</label>
            </div>

            <label>
              Imagen externa (URL o subida a S3/R2)
              <input placeholder="https://..." {...register("imageUrl")} />
            </label>
            {errors.imageUrl && <span className="error">{errors.imageUrl.message}</span>}

            <label>
              Subir archivo (JPG/PNG/WEBP, máx. 3 MB)
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
            {health && !health.features.uploads && (
              <span className="muted small">Tip: si no configuraste S3/R2 en el backend, podés pegar una URL pública arriba.</span>
            )}
            {uploading && <span className="muted small">Subiendo imagen…</span>}
            {watch("imageUrl") && <img className="thumb" src={watch("imageUrl")} alt="Vista previa" />}

            {error && <p className="error">{error}</p>}
            <div className="row end">
              <button type="button" className="btn secondary" disabled={isSubmitting} onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn" disabled={isSubmitting || uploading}>{isSubmitting ? "Guardando…" : "Guardar"}</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal de confirmación: baja lógica (por defecto) o baja física */}
      {toDelete && (
        <div className="overlay" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget && !deleting) setToDelete(null); }}>
          <div className="modal stack">
            <h3>Eliminar "{toDelete.name}"</h3>
            <p className="muted">
              <b>Dar de baja</b> lo oculta de la vista pública pero conserva el registro (baja lógica).{" "}
              <b>Eliminar definitivamente</b> lo borra de la base de datos y lo quita de las rutinas (baja física).
            </p>
            <div className="row end">
              <button type="button" className="btn secondary" disabled={deleting} onClick={() => setToDelete(null)}>Cancelar</button>
              {toDelete.active && (
                <button type="button" className="btn danger" disabled={deleting} onClick={() => void confirmDelete(false)}>
                  Dar de baja
                </button>
              )}
              <button type="button" className="btn danger" disabled={deleting} onClick={() => void confirmDelete(true)}>
                {deleting ? "Eliminando…" : "Eliminar definitivamente"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
