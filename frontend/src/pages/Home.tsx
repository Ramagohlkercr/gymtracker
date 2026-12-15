import { useState } from "react";
import { useGetExercisesQuery, useGetRoutinesQuery } from "../app/api";
import { Pagination } from "../components/Pagination";
import { LEVELS } from "../app/types";

// Vista pública: datos reales obtenidos del backend.
export default function Home() {
  const [rPage, setRPage] = useState(1);
  const [level, setLevel] = useState("");
  const [ePage, setEPage] = useState(1);
  const [search, setSearch] = useState("");
  const routines = useGetRoutinesQuery({ page: rPage, limit: 4, level });
  const exercises = useGetExercisesQuery({ page: ePage, limit: 6, search });

  return (
    <>
      <h1>Rutinas</h1>
      <div className="row">
        <select value={level} onChange={(e) => { setLevel(e.target.value); setRPage(1); }}>
          <option value="">Todos los niveles</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      {routines.isLoading && <p className="muted">Cargando…</p>}
      {routines.isError && <p className="error">No se pudieron cargar las rutinas.</p>}
      <div className="grid">
        {routines.data?.data.map((r) => (
          <article className="card" key={r._id}>
            <h3>{r.name} {r.featured && <span className="badge">★ Destacada</span>}</h3>
            <p className="muted">{r.level} · {r.durationMinutes} min</p>
            <p>{r.description}</p>
            <ul>{r.exercises.map((e) => <li key={e._id}>{e.name}</li>)}</ul>
          </article>
        ))}
      </div>
      {routines.data && <Pagination page={routines.data.page} pages={routines.data.pages} onChange={setRPage} />}

      <h1>Ejercicios</h1>
      <input placeholder="Buscar ejercicio…" value={search} onChange={(e) => { setSearch(e.target.value); setEPage(1); }} />
      {exercises.isLoading && <p className="muted">Cargando…</p>}
      {exercises.isError && <p className="error">No se pudieron cargar los ejercicios.</p>}
      <div className="grid">
        {exercises.data?.data.map((e) => (
          <article className="card" key={e._id}>
            {e.imageUrl && <img src={e.imageUrl} alt={e.name} />}
            <h3>{e.name}</h3>
            <p className="muted">{e.muscleGroup} · dificultad {e.difficulty}/5 · {e.requiresEquipment ? "con equipo" : "sin equipo"}</p>
            <p>{e.description}</p>
          </article>
        ))}
      </div>
      {exercises.data?.total === 0 && <p className="muted">Sin resultados.</p>}
      {exercises.data && <Pagination page={exercises.data.page} pages={exercises.data.pages} onChange={setEPage} />}
    </>
  );
}
