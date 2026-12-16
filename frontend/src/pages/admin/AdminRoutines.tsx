import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  errorMessage, useCreateRoutineMutation, useDeleteRoutineMutation, useGetExercisesQuery,
  useGetRoutinesQuery, useUpdateRoutineMutation,
} from "../../app/api";
import { useDebouncedValue } from "../../app/hooks";
import { useAppDispatch } from "../../app/store";
import { LEVELS, type Routine, type RoutineSort } from "../../app/types";
import { ConfirmModal } from "../../components/ConfirmModal";
import { Pagination } from "../../components/Pagination";
import { TableSkeleton } from "../../components/Skeletons";
import { pushToast } from "../../features/toastSlice";

const schema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  description: z.string().max(500, "Máximo 500 caracteres"),
  level: z.enum(LEVELS),
  durationMinutes: z.number({ error: "Ingresá un número" }).int().min(5, "Mínimo 5 minutos").max(300, "Máximo 300 minutos"),
  featured: z.boolean(),
  exercises: z.array(z.string()),
});
type Form = z.infer<typeof schema>;
const empty: Form = { name: "", description: "", level: "principiante", durationMinutes: 30, featured: false, exercises: [] };

export default function AdminRoutines() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [featuredFilter, setFeaturedFilter] = useState<"" | "true" | "false">("");
  const [rSort, setRSort] = useState<RoutineSort>("recent");
  const [exerciseFilter, setExerciseFilter] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 280);

  const { data, isLoading } = useGetRoutinesQuery({
    page,
    limit,
    search: debouncedSearch || undefined,
    level: level || undefined,
    featured: featuredFilter === "" ? undefined : featuredFilter === "true",
    sort: rSort !== "recent" ? rSort : undefined,
  });
  const allExercises = useGetExercisesQuery({ limit: 50 });

  const [create] = useCreateRoutineMutation();
  const [update] = useUpdateRoutineMutation();
  const [remove] = useDeleteRoutineMutation();
  const dispatch = useAppDispatch();

  const [editing, setEditing] = useState<Routine | "new" | null>(null);
  const [toDelete, setToDelete] = useState<Routine | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: empty,
  });

  const selectedIds = watch("exercises");

  const selectedEquipmentCount = useMemo(() => {
    const list = allExercises.data?.data ?? [];
    const selectedSet = new Set(selectedIds);
    return list.filter((e) => selectedSet.has(e._id) && e.requiresEquipment).length;
  }, [allExercises.data?.data, selectedIds]);

  const filteredExercises = useMemo(() => {
    const list = allExercises.data?.data ?? [];
    const q = exerciseFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter((e) => e.name.toLowerCase().includes(q) || e.muscleGroup.toLowerCase().includes(q));
  }, [allExercises.data?.data, exerciseFilter]);

  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) setEditing(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, isSubmitting]);

  const open = (r: Routine | "new") => {
    setError("");
    setExerciseFilter("");
    setEditing(r);
    reset(
      r === "new"
        ? empty
        : {
            name: r.name,
            description: r.description,
            level: r.level,
            durationMinutes: r.durationMinutes,
            featured: r.featured,
            exercises: r.exercises.map((e) => e._id),
          },
    );
  };

  const onSubmit = async (values: Form) => {
    setError("");
    try {
      if (editing === "new") {
        await create(values).unwrap();
        dispatch(pushToast(`Rutina "${values.name}" creada`));
      } else if (editing) {
        await update({ id: editing._id, body: values }).unwrap();
        dispatch(pushToast(`Rutina "${values.name}" actualizada`));
      }
      setEditing(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    try {
      await remove(toDelete._id).unwrap();
      dispatch(pushToast(`Rutina "${toDelete.name}" eliminada`, "info"));
      setToDelete(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="stack">
      <div className="row between">
        <h2 style={{ margin: 0 }}>Rutinas ({data?.total ?? 0})</h2>
        <button type="button" className="btn" onClick={() => open("new")}>+ Nueva rutina</button>
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Buscar rutina…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <select style={{ width: "auto" }} value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}>
          <option value="">Todos los niveles</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select
          style={{ width: "auto" }}
          aria-label="Filtrar por destacadas"
          value={featuredFilter}
          onChange={(e) => { setFeaturedFilter(e.target.value as "" | "true" | "false"); setPage(1); }}
        >
          <option value="">Todas</option>
          <option value="true">Solo destacadas</option>
          <option value="false">No destacadas</option>
        </select>
        <select
          style={{ width: "auto" }}
          aria-label="Ordenar rutinas"
          value={rSort}
          onChange={(e) => { setRSort(e.target.value as RoutineSort); setPage(1); }}
        >
          <option value="recent">Más recientes</option>
          <option value="duration_asc">Menor duración</option>
          <option value="duration_desc">Mayor duración</option>
          <option value="name">Nombre A-Z</option>
        </select>
      </div>

      {error && !editing && <p className="error">{error}</p>}

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : data?.data.length === 0 ? (
        <div className="card empty-state">
          <p className="muted">No hay rutinas para mostrar.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Nombre</th><th>Nivel</th><th>Duración</th><th>Ejercicios</th><th style={{ textAlign: "right" }}>Acciones</th></tr>
            </thead>
            <tbody>
              {data?.data.map((r) => (
                <tr key={r._id}>
                  <td><strong>{r.name}</strong> {r.featured && <span className="badge solid">★</span>}</td>
                  <td><span className="badge">{r.level}</span></td>
                  <td>{r.durationMinutes} min</td>
                  <td>{r.exercises.length}</td>
                  <td>
                    <div className="row end">
                      <button type="button" className="btn secondary sm" onClick={() => open(r)}>Editar</button>
                      <button type="button" className="btn danger sm" onClick={() => setToDelete(r)}>Eliminar</button>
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
            <h3>{editing === "new" ? "Nueva rutina" : "Editar rutina"}</h3>
            <label>Nombre<input {...register("name")} /></label>
            {errors.name && <span className="error">{errors.name.message}</span>}

            <label>Descripción<textarea {...register("description")} /></label>
            {errors.description && <span className="error">{errors.description.message}</span>}

            <div className="row">
              <label style={{ flex: 1 }}>
                Nivel
                <select {...register("level")}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
              </label>
              <label style={{ width: 160 }}>
                Duración (min)
                <input type="number" min={5} max={300} {...register("durationMinutes", { valueAsNumber: true })} />
              </label>
            </div>
            {errors.durationMinutes && <span className="error">{errors.durationMinutes.message}</span>}

            <label className="check"><input type="checkbox" {...register("featured")} /> Destacada en portada</label>

            <fieldset className="stack-sm">
              <div className="row between" style={{ alignItems: "center" }}>
                <legend style={{ margin: 0 }}>
                  Ejercicios ({selectedIds.length} seleccionados{selectedIds.length > 0 ? `, ${selectedEquipmentCount} con equipo` : ""})
                </legend>
                {selectedIds.length > 0 && (
                  <button type="button" className="btn ghost sm" onClick={() => setValue("exercises", [])}>
                    Limpiar selección
                  </button>
                )}
              </div>
              <input
                type="search"
                placeholder="Filtrar ejercicios disponibles…"
                value={exerciseFilter}
                onChange={(e) => setExerciseFilter(e.target.value)}
              />
              <div className="checks">
                {filteredExercises.map((e) => (
                  <label className="check small" key={e._id}>
                    <input type="checkbox" value={e._id} {...register("exercises")} /> {e.name}
                  </label>
                ))}
                {filteredExercises.length === 0 && <span className="muted small">Sin coincidencias.</span>}
              </div>
            </fieldset>

            {error && <p className="error">{error}</p>}
            <div className="row end">
              <button type="button" className="btn secondary" disabled={isSubmitting} onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn" disabled={isSubmitting}>{isSubmitting ? "Guardando…" : "Guardar"}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!toDelete}
        title="Eliminar rutina"
        message={`¿Eliminar definitivamente "${toDelete?.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        busy={deleting}
        onCancel={() => { setError(""); setToDelete(null); }}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
