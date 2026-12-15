import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  errorMessage, useCreateExerciseMutation, useDeleteExerciseMutation, useGetExercisesQuery,
  useUpdateExerciseMutation, useUploadImageMutation,
} from "../../app/api";
import { MUSCLE_GROUPS, type Exercise } from "../../app/types";
import { Pagination } from "../../components/Pagination";

const schema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres"),
  description: z.string(),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  difficulty: z.number({ error: "Ingresá un número" }).int().min(1, "Mínimo 1").max(5, "Máximo 5"),
  requiresEquipment: z.boolean(),
  imageUrl: z.string(),
  active: z.boolean(),
});
type Form = z.infer<typeof schema>;
const empty: Form = { name: "", description: "", muscleGroup: "pecho", difficulty: 1, requiresEquipment: false, imageUrl: "", active: true };

export default function AdminExercises() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetExercisesQuery({ page, limit: 8, all: true });
  const [create] = useCreateExerciseMutation();
  const [update] = useUpdateExerciseMutation();
  const [remove] = useDeleteExerciseMutation();
  const [upload, { isLoading: uploading }] = useUploadImageMutation();
  const [editing, setEditing] = useState<Exercise | "new" | null>(null);
  const [toDelete, setToDelete] = useState<Exercise | null>(null);
  const [error, setError] = useState("");
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: empty });

  const open = (e: Exercise | "new") => {
    setError("");
    setEditing(e);
    reset(e === "new" ? empty : { ...e });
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

  const onFile = async (file?: File) => {
    if (!file) return;
    try {
      const { url } = await upload(file).unwrap();
      setValue("imageUrl", url);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const confirmDelete = async (hard: boolean) => {
    if (!toDelete) return;
    try {
      await remove({ id: toDelete._id, hard }).unwrap();
    } catch (err) {
      setError(errorMessage(err));
    }
    setToDelete(null);
  };

  return (
    <>
      <div className="row between">
        <h2>Ejercicios</h2>
        <button className="btn" onClick={() => open("new")}>+ Nuevo ejercicio</button>
      </div>
      {error && !editing && <p className="error">{error}</p>}
      {isLoading && <p className="muted">Cargando…</p>}
      <table>
        <thead><tr><th>Nombre</th><th>Grupo</th><th>Dif.</th><th>Equipo</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {data?.data.map((e) => (
            <tr key={e._id} className={e.active ? "" : "inactive"}>
              <td>{e.name}</td><td>{e.muscleGroup}</td><td>{e.difficulty}</td>
              <td>{e.requiresEquipment ? "Sí" : "No"}</td><td>{e.active ? "Activo" : "Dado de baja"}</td>
              <td className="row end">
                <button className="btn secondary" onClick={() => open(e)}>Editar</button>
                <button className="btn danger" onClick={() => setToDelete(e)}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}

      {editing && (
        <div className="overlay">
          <form className="modal form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <h3>{editing === "new" ? "Nuevo ejercicio" : "Editar ejercicio"}</h3>
            <label>Nombre<input {...register("name")} /></label>
            {errors.name && <span className="error">{errors.name.message}</span>}
            <label>Descripción<textarea {...register("description")} /></label>
            <label>Grupo muscular
              <select {...register("muscleGroup")}>{MUSCLE_GROUPS.map((m) => <option key={m}>{m}</option>)}</select>
            </label>
            <label>Dificultad (1-5)<input type="number" {...register("difficulty", { valueAsNumber: true })} /></label>
            {errors.difficulty && <span className="error">{errors.difficulty.message}</span>}
            <label className="check"><input type="checkbox" {...register("requiresEquipment")} /> Requiere equipo</label>
            <label className="check"><input type="checkbox" {...register("active")} /> Activo</label>
            <label>Imagen (JPG/PNG/WEBP)
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            {uploading && <span className="muted">Subiendo…</span>}
            {watch("imageUrl") && <img className="thumb" src={watch("imageUrl")} alt="Vista previa" />}
            {error && <p className="error">{error}</p>}
            <div className="row end">
              <button type="button" className="btn secondary" onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn">Guardar</button>
            </div>
          </form>
        </div>
      )}

      {/* Modal de confirmación: baja lógica (por defecto) o baja física */}
      {toDelete && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="modal">
            <h3>Eliminar "{toDelete.name}"</h3>
            <p>
              <b>Dar de baja</b> lo oculta de la vista pública pero conserva el registro (baja lógica).
              <b> Eliminar definitivamente</b> lo borra de la base de datos (baja física).
            </p>
            <div className="row end">
              <button className="btn secondary" onClick={() => setToDelete(null)}>Cancelar</button>
              <button className="btn danger" onClick={() => confirmDelete(false)}>Dar de baja</button>
              <button className="btn danger" onClick={() => confirmDelete(true)}>Eliminar definitivamente</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
