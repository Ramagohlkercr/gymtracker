import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../app/store";
import { dismissToast } from "../features/toastSlice";

export function ToastContainer() {
  const toasts = useAppSelector((s) => s.toast);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) => window.setTimeout(() => dispatch(dismissToast(t.id)), 3600));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [toasts, dispatch]);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{t.message}</span>
          <button
            type="button"
            className="btn ghost sm"
            aria-label="Cerrar notificación"
            onClick={() => dispatch(dismissToast(t.id))}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
