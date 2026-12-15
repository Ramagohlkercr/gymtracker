import { useState } from "react";
import { authErrorMessage, useGetHealthQuery } from "../app/api";
import { authClient } from "../app/authClient";

export function GoogleButton({ onError }: { onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const { data: health, isError: backendOffline } = useGetHealthQuery();

  const handleGoogle = async () => {
    onError("");
    if (backendOffline) {
      return onError("El servidor backend (puerto 4000) no está iniciado.");
    }
    if (health && !health.features.googleAuth) {
      return onError("Falta configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en backend/.env.");
    }
    setBusy(true);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: window.location.origin,
      });
      if (error) onError(authErrorMessage(error, "No se pudo iniciar sesión con Google"));
    } catch {
      onError("No se pudo conectar con el servidor para autenticar con Google");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="divider">o</div>
      <button type="button" className="btn secondary" disabled={busy} onClick={() => void handleGoogle()}>
        {busy ? "Redirigiendo a Google…" : "Continuar con Google"}
      </button>
    </>
  );
}
