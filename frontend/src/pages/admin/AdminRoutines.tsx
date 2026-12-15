import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  errorMessage, useCreateRoutineMutation, useDeleteRoutineMutation, useGetExercisesQuery,
  useGetRoutinesQuery, useUpdateRoutineMutation,
} from "../../app/api";
import { LEVELS, type Routine } from "../../app/types";
import { ConfirmModal } from "../../components/ConfirmModal";
import { Pagination } from "../../components/Pagination";

const schema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres"),
  description: z.string(),
  level: z.enum(LEVELS),
  durationMinutes: z.number({ error: "Ingresá un número" }).int().min(5, "Mínimo 5 minutos").max(300, "Máximo 300 minutos"),
  featured: z.boolean(),
  exercises: z.array(z.string()),
});
type Form = z.infer<typeof schema>;
const empty: Form = { name: "", description: "", level: "principiante", durationMinutes: 30, featured: false, exercises: [] };

export default function AdminRoutines() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetRoutinesQuery({ page, limit: 8 });
  const allExercises = useGetExercisesQuery({ limit: 50 });
  const [create] = useCreateRoutineMutation();
  const [update] = useUpdateRoutineMutation();
  const [remove] = useDeleteRoutineMutation();
  const [editing, setEditing] = useState<Routine | "new" | null>(null);
  const [toDelete, setToDelete] = useState<Routine | null>(null);
  const [error, setError] = useState("");
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: empty });

  const open = (r: Routine | "new") => {
    setError("");
    setEditing(r);
    reset(r === "new" ? empty : { ...r, exercises: r.exercises.map((e) => e._id) });
  };

  const onSubmit = async (values: Form) => {
    try {
      if (editing === "new") await create(values).unwrap();
      else if (editing) await update({ id: editing._id, body: values }).unwrap();
      setEditing(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove(toDelete._id).unwrap();
    } catch (err) {
      setError(errorMessage(err));
    }
    setToDelete(null);
  };

  return (
    <>
      <div className="row between">
        <h2>Rutinas</h2>
        <button className="btn" onClick={() => open("new")}>+ Nueva rutina</button>
      </div>
      {error && !editing && <p className="error">{error}</p>}
      {isLoading && <p className="muted">Cargando…</p>}
      <table>
        <thead><tr><th>Nombre</th><th>Nivel</th><th>Duración</th><th>Ejercicios</th><th></th></tr></thead>
        <tbody>
          {data?.data.map((r) => (
            <tr key={r._id}>
              <td>{r.name} {r.featured && "★"}</td><td>{r.level}</td><td>{r.durationMinutes} min</td><td>{r.exercises.length}</td>
              <td className="row end">
                <button className="btn secondary" onClick={() => open(r)}>Editar</button>
                <button className="btn danger" onClick={() => setToDelete(r)}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}

      {editing && (
        <div className="overlay">
          <form className="modal form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <h3>{editing === "new" ? "Nueva rutina" : "Editar rutina"}</h3>
            <label>Nombre<input {...register("name")} /></label>
            {errors.name && <span className="error">{errors.name.message}</span>}
            <label>Descripción<textarea {...register("description")} /></label>
            <label>Nivel<select {...register("level")}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
            <label>Duración (minutos)<input type="number" {...register("durationMinutes", { valueAsNumber: true })} /></label>
            {errors.durationMinutes && <span className="error">{errors.durationMinutes.message}</span>}
            <label className="check"><input type="checkbox" {...register("featured")} /> Destacada</label>
            <fieldset>
              <legend>Ejercicios</legend>
              <div className="checks">
                {allExercises.data?.data.map((e) => (
                  <label className="check" key={e._id}><input type="checkbox" value={e._id} {...register("exercises")} /> {e.name}</label>
                ))}
              </div>
            </fieldset>
            {error && <p className="error">{error}</p>}
            <div className="row end">
              <button type="button" className="btn secondary" onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn">Guardar</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!toDelete}
        title="Eliminar rutina"
        message={`¿Eliminar definitivamente "${toDelete?.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
