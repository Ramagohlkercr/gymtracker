import { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useGetExercisesQuery, useGetRoutinesQuery } from "../app/api";
import { useDebouncedValue } from "../app/hooks";
import { useAppSelector } from "../app/store";
import { LEVELS, MUSCLE_GROUPS, type Exercise, type Routine, type RoutineSort } from "../app/types";
import { DifficultyMeter } from "../components/DifficultyMeter";
import { Pagination } from "../components/Pagination";
import { RoutineModal } from "../components/RoutineModal";
import { CardGridSkeleton } from "../components/Skeletons";

const LEVEL_BADGE: Record<Routine["level"], string> = {
  principiante: "success",
  intermedio: "warning",
  avanzado: "danger",
};

const RoutineCard = memo(function RoutineCard({ routine, onSelect }: { routine: Routine; onSelect: (r: Routine) => void }) {
  const hasExercises = routine.exercises.length > 0;
  const needsEquipment = routine.exercises.some((e) => e.requiresEquipment);

  return (
    <article
      className="card interactive"
      tabIndex={0}
      onClick={() => onSelect(routine)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(routine);
        }
      }}
    >
      <div className="row between">
        <span className={`badge ${LEVEL_BADGE[routine.level]}`}>{routine.level}</span>
        <div className="row" style={{ gap: 6 }}>
          {hasExercises && (
            <span className="badge neutral">{needsEquipment ? "Con equipo" : "Sin equipo"}</span>
          )}
          <span className="muted small">{routine.durationMinutes} min</span>
        </div>
      </div>
      <div className="row between">
        <h3>{routine.name}</h3>
        {routine.featured && <span className="badge solid">★ Destacada</span>}
      </div>
      <p className="muted small clamp-2">{routine.description || "Rutina de entrenamiento personalizada."}</p>
      <div className="chip-list">
        {routine.exercises.slice(0, 4).map((e) => (
          <span className="chip" key={e._id}>{e.name}</span>
        ))}
        {routine.exercises.length > 4 && <span className="chip">+{routine.exercises.length - 4} más</span>}
        {routine.exercises.length === 0 && <span className="muted small">Sin ejercicios asignados</span>}
      </div>
    </article>
  );
});

const ExerciseCard = memo(function ExerciseCard({ exercise, onSelect }: { exercise: Exercise; onSelect: (e: Exercise) => void }) {
  return (
    <article
      className="card interactive"
      tabIndex={0}
      onClick={() => onSelect(exercise)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(exercise);
        }
      }}
    >
      {exercise.imageUrl ? (
        <img className="card-cover" src={exercise.imageUrl} alt={exercise.name} loading="lazy" decoding="async" />
      ) : (
        <div className="card-placeholder" aria-hidden="true">
          <span>🏋️</span>
          <span>{exercise.muscleGroup}</span>
        </div>
      )}
      <div className="row between">
        <span className="badge">{exercise.muscleGroup}</span>
        <span className="badge neutral">{exercise.requiresEquipment ? "Con equipo" : "Sin equipo"}</span>
      </div>
      <h3>{exercise.name}</h3>
      <p className="muted small clamp-2">{exercise.description || "Sin descripción adicional."}</p>
      <DifficultyMeter value={exercise.difficulty} />
    </article>
  );
});

// Vista pública: datos reales obtenidos del backend.
export default function Home() {
  const user = useAppSelector((s) => s.auth.user);

  const [rPage, setRPage] = useState(1);
  const [rLimit, setRLimit] = useState(4);
  const [level, setLevel] = useState("");
  const [rSearch, setRSearch] = useState("");
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [maxDuration, setMaxDuration] = useState("");
  const [rSort, setRSort] = useState<RoutineSort>("recent");

  const [ePage, setEPage] = useState(1);
  const [eLimit, setELimit] = useState(6);
  const [eSearch, setESearch] = useState("");
  const [muscleGroup, setMuscleGroup] = useState("");
  const [equipmentFilter, setEquipmentFilter] = useState<"" | "true" | "false">("");

  const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  const debouncedRSearch = useDebouncedValue(rSearch.trim(), 280);
  const debouncedESearch = useDebouncedValue(eSearch.trim(), 280);

  const routines = useGetRoutinesQuery({
    page: rPage,
    limit: rLimit,
    level: level || undefined,
    search: debouncedRSearch || undefined,
    featured: onlyFeatured ? true : undefined,
    maxDuration: maxDuration ? Number(maxDuration) : undefined,
    sort: rSort !== "recent" ? rSort : undefined,
  });

  const exercises = useGetExercisesQuery({
    page: ePage,
    limit: eLimit,
    search: debouncedESearch || undefined,
    muscleGroup: muscleGroup || undefined,
    requiresEquipment: equipmentFilter === "" ? undefined : equipmentFilter === "true",
  });

  useEffect(() => {
    if (!selectedExercise) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedExercise(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedExercise]);

  const resetRoutineFilters = () => {
    setLevel("");
    setRSearch("");
    setOnlyFeatured(false);
    setMaxDuration("");
    setRSort("recent");
    setRPage(1);
  };

  const resetExerciseFilters = () => {
    setESearch("");
    setMuscleGroup("");
    setEquipmentFilter("");
    setEPage(1);
  };

  const hasRoutineFilters = Boolean(level || rSearch || onlyFeatured || maxDuration || rSort !== "recent");
  const hasExerciseFilters = Boolean(eSearch || muscleGroup || equipmentFilter);

  return (
    <>
      <section className="hero">
        <div className="stack-sm">
          <h1>Armá tu sesión con criterio, sin improvisar</h1>
          <p>
            Elegí rutinas por nivel y duración, activá el cronómetro en vivo mientras entrenás
            {user
              ? " o pedile al Coach qué te conviene según tu tiempo y equipo."
              : " o creá tu cuenta gratis para consultar al Coach según tu tiempo y equipo."}
          </p>
          <div className="row" style={{ marginTop: 6 }}>
            <a href="#rutinas" className="btn">Explorar rutinas</a>
            {user ? (
              <Link to="/assistant" className="btn secondary">Hablar con el Coach</Link>
            ) : (
              <Link to="/register" className="btn secondary">Crear cuenta gratis</Link>
            )}
          </div>
        </div>
        <div className="hero-stats">
          <div className="stat-box">
            <div className="stat-value">{routines.data?.total ?? "—"}</div>
            <div className="stat-label">Rutinas</div>
          </div>
          <div className="stat-box">
            <div className="stat-value">{exercises.data?.total ?? "—"}</div>
            <div className="stat-label">Ejercicios</div>
          </div>
        </div>
      </section>

      <section id="rutinas">
        <div className="section-head">
          <div>
            <h2>Rutinas listas para entrenar</h2>
            <p className="muted small">Abrí cualquier rutina para iniciar el cronómetro e ir marcando cada ejercicio.</p>
          </div>
          {hasRoutineFilters && (
            <button type="button" className="btn ghost sm" onClick={resetRoutineFilters}>Limpiar filtros</button>
          )}
        </div>

        <div className="toolbar">
          <input
            className="search-input"
            type="search"
            placeholder="Buscar rutina…"
            aria-label="Buscar rutina"
            value={rSearch}
            onChange={(e) => { setRSearch(e.target.value); setRPage(1); }}
          />
          <div className="pills" role="group" aria-label="Filtrar por nivel">
            <button type="button" className={`pill ${level === "" ? "active" : ""}`} onClick={() => { setLevel(""); setRPage(1); }}>
              Todos
            </button>
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                className={`pill ${level === l ? "active" : ""}`}
                onClick={() => { setLevel(l); setRPage(1); }}
              >
                {l}
              </button>
            ))}
          </div>
          <select
            style={{ width: "auto" }}
            aria-label="Filtrar por duración máxima"
            value={maxDuration}
            onChange={(e) => { setMaxDuration(e.target.value); setRPage(1); }}
          >
            <option value="">Cualquier duración</option>
            <option value="30">Hasta 30 min</option>
            <option value="45">Hasta 45 min</option>
            <option value="60">Hasta 60 min</option>
          </select>
          <select
            style={{ width: "auto" }}
            aria-label="Ordenar rutinas"
            value={rSort}
            onChange={(e) => { setRSort(e.target.value as RoutineSort); setRPage(1); }}
          >
            <option value="recent">Más recientes</option>
            <option value="duration_asc">Menor duración</option>
            <option value="duration_desc">Mayor duración</option>
            <option value="name">Nombre A-Z</option>
          </select>
          <label className="check small">
            <input
              type="checkbox"
              checked={onlyFeatured}
              onChange={(e) => { setOnlyFeatured(e.target.checked); setRPage(1); }}
            />
            Solo destacadas
          </label>
        </div>

        {routines.isLoading && <CardGridSkeleton count={4} />}
        {routines.isError && (
          <div className="card empty-state">
            <p className="error">No se pudieron cargar las rutinas (verificá que el backend esté activo).</p>
            <button type="button" className="btn secondary sm" onClick={() => void routines.refetch()}>Reintentar</button>
          </div>
        )}
        {!routines.isLoading && !routines.isError && routines.data?.total === 0 ? (
          <div className="card empty-state">
            <p className="muted">No encontramos rutinas con esos filtros.</p>
            {hasRoutineFilters && <button type="button" className="btn secondary sm" onClick={resetRoutineFilters}>Mostrar todas</button>}
          </div>
        ) : (
          <div className="grid">
            {routines.data?.data.map((r) => (
              <RoutineCard key={r._id} routine={r} onSelect={setSelectedRoutine} />
            ))}
          </div>
        )}
        {routines.data && (
          <Pagination
            page={routines.data.page}
            pages={routines.data.pages}
            total={routines.data.total}
            limit={rLimit}
            limitOptions={[2, 4, 8, 12]}
            onChange={setRPage}
            onLimitChange={(l) => { setRLimit(l); setRPage(1); }}
          />
        )}
      </section>

      <section id="ejercicios">
        <div className="section-head">
          <div>
            <h2>Biblioteca de ejercicios</h2>
            <p className="muted small">Filtrá por músculo, dificultad o si entrenás en casa o en el gimnasio.</p>
          </div>
          {hasExerciseFilters && (
            <button type="button" className="btn ghost sm" onClick={resetExerciseFilters}>Limpiar filtros</button>
          )}
        </div>

        <div className="toolbar">
          <input
            className="search-input"
            type="search"
            placeholder="Buscar ejercicio…"
            aria-label="Buscar ejercicio"
            value={eSearch}
            onChange={(e) => { setESearch(e.target.value); setEPage(1); }}
          />
          <select
            style={{ width: "auto", minWidth: 180 }}
            aria-label="Filtrar por equipamiento"
            value={equipmentFilter}
            onChange={(e) => { setEquipmentFilter(e.target.value as "" | "true" | "false"); setEPage(1); }}
          >
            <option value="">Con y sin equipo</option>
            <option value="false">Solo sin equipo</option>
            <option value="true">Solo con equipo</option>
          </select>
        </div>

        <div className="pills" style={{ marginBottom: 14 }} role="group" aria-label="Filtrar por grupo muscular">
          <button type="button" className={`pill ${muscleGroup === "" ? "active" : ""}`} onClick={() => { setMuscleGroup(""); setEPage(1); }}>
            Todos los grupos
          </button>
          {MUSCLE_GROUPS.map((m) => (
            <button
              key={m}
              type="button"
              className={`pill ${muscleGroup === m ? "active" : ""}`}
              onClick={() => { setMuscleGroup(m); setEPage(1); }}
            >
              {m}
            </button>
          ))}
        </div>

        {exercises.isLoading && <CardGridSkeleton count={6} />}
        {exercises.isError && (
          <div className="card empty-state">
            <p className="error">No se pudieron cargar los ejercicios (verificá que el backend esté activo).</p>
            <button type="button" className="btn secondary sm" onClick={() => void exercises.refetch()}>Reintentar</button>
          </div>
        )}
        {!exercises.isLoading && !exercises.isError && exercises.data?.total === 0 ? (
          <div className="card empty-state">
            <p className="muted">No hay ejercicios que coincidan con tu búsqueda.</p>
            {hasExerciseFilters && <button type="button" className="btn secondary sm" onClick={resetExerciseFilters}>Ver todos los ejercicios</button>}
          </div>
        ) : (
          <div className="grid">
            {exercises.data?.data.map((e) => (
              <ExerciseCard key={e._id} exercise={e} onSelect={setSelectedExercise} />
            ))}
          </div>
        )}
        {exercises.data && (
          <Pagination
            page={exercises.data.page}
            pages={exercises.data.pages}
            total={exercises.data.total}
            limit={eLimit}
            limitOptions={[3, 6, 12, 24]}
            onChange={setEPage}
            onLimitChange={(l) => { setELimit(l); setEPage(1); }}
          />
        )}
      </section>

      {selectedRoutine && (
        <RoutineModal routine={selectedRoutine} onClose={() => setSelectedRoutine(null)} />
      )}

      {selectedExercise && (
        <div className="overlay" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) setSelectedExercise(null); }}>
          <div className="modal stack">
            {selectedExercise.imageUrl && (
              <img className="card-cover" style={{ height: 220 }} src={selectedExercise.imageUrl} alt={selectedExercise.name} />
            )}
            <div className="row between">
              <span className="badge">{selectedExercise.muscleGroup}</span>
              <span className="badge neutral">{selectedExercise.requiresEquipment ? "Requiere equipo" : "Sin equipo"}</span>
            </div>
            <h3>{selectedExercise.name}</h3>
            <p className="muted">{selectedExercise.description || "Sin descripción adicional."}</p>
            <DifficultyMeter value={selectedExercise.difficulty} />
            <div className="row end">
              <button type="button" className="btn secondary" onClick={() => setSelectedExercise(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
