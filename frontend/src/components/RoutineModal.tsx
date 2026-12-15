import { useEffect, useState } from "react";
import type { Routine } from "../app/types";
import { DifficultyMeter } from "./DifficultyMeter";

const LEVEL_BADGE: Record<Routine["level"], string> = {
  principiante: "success",
  intermedio: "warning",
  avanzado: "danger",
};

function formatTime(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function RoutineModal({ routine, onClose }: { routine: Routine; onClose: () => void }) {
  const initialSeconds = routine.durationMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState<string[]>([]);

  useEffect(() => {
    setSecondsLeft(routine.durationMinutes * 60);
    setRunning(false);
    setCompleted([]);
  }, [routine._id, routine.durationMinutes]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleExercise = (id: string) => {
    setCompleted((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalEx = routine.exercises.length;
  const progressPct = totalEx > 0 ? Math.round((completed.length / totalEx) * 100) : 0;

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal stack">
        <div className="row between">
          <span className={`badge ${LEVEL_BADGE[routine.level]}`}>{routine.level}</span>
          <span className="muted small">{routine.durationMinutes} minutos</span>
        </div>

        <h3>
          {routine.name} {routine.featured && <span className="badge solid">★ Destacada</span>}
        </h3>
        <p className="muted">{routine.description || "Sin descripción."}</p>

        <div className="timer-box">
          <div className="row between">
            <div>
              <div className="muted small">Cronómetro de sesión</div>
              <div className="timer-digits">{formatTime(secondsLeft)}</div>
            </div>
            <div className="row">
              <button type="button" className="btn sm" onClick={() => setRunning((r) => !r)}>
                {running ? "Pausar" : secondsLeft === initialSeconds ? "Iniciar rutina" : "Reanudar"}
              </button>
              <button
                type="button"
                className="btn secondary sm"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(initialSeconds);
                  setCompleted([]);
                }}
              >
                Reiniciar
              </button>
            </div>
          </div>
          {totalEx > 0 && (
            <div className="stack-sm" style={{ marginTop: 10 }}>
              <div className="row between small muted">
                <span>Progreso: {completed.length} de {totalEx} ejercicios</span>
                <span>{progressPct}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
              {progressPct === 100 && (
                <div className="badge success" style={{ alignSelf: "flex-start" }}>
                  ¡Rutina completada!
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <h4 style={{ margin: "0 0 8px" }}>Ejercicios incluidos ({totalEx})</h4>
          {totalEx === 0 ? (
            <p className="muted small">Esta rutina todavía no tiene ejercicios asignados.</p>
          ) : (
            <div className="stack-sm">
              {routine.exercises.map((ex) => {
                const done = completed.includes(ex._id);
                return (
                  <label
                    key={ex._id}
                    className={`card ${done ? "done-item" : ""}`}
                    style={{ padding: 12, cursor: "pointer", display: "block" }}
                  >
                    <div className="row between">
                      <span className="row" style={{ gap: 8 }}>
                        <input
                          type="checkbox"
                          style={{ width: "auto", accentColor: "var(--accent)" }}
                          checked={done}
                          onChange={() => toggleExercise(ex._id)}
                        />
                        <strong style={{ textDecoration: done ? "line-through" : undefined }}>{ex.name}</strong>
                      </span>
                      <span className="badge">{ex.muscleGroup}</span>
                    </div>
                    <div className="row between" style={{ marginTop: 6 }}>
                      <DifficultyMeter value={ex.difficulty} />
                      <span className="muted small">{ex.requiresEquipment ? "Con equipo" : "Sin equipo"}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="row end">
          <button type="button" className="btn secondary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
