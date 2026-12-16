import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { authErrorMessage, useGetHealthQuery } from "../app/api";
import { authClient } from "../app/authClient";
import { useAppDispatch } from "../app/store";
import { GoogleButton } from "../components/GoogleButton";
import { fetchSession } from "../features/authSlice";
import { pushToast } from "../features/toastSlice";

const OAUTH_ERRORS: Record<string, string> = {
  access_denied: "Cancelaste el inicio de sesión con Google.",
  unable_to_link_account: "No se pudo vincular tu cuenta de Google.",
  oauth_error: "Ocurrió un error al autenticar con Google. Intentá nuevamente.",
};

const schema = z.object({
  email: z.string().trim().min(1, "El email es obligatorio").email("Email inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});
type Form = z.infer<typeof schema>;

export default function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { isError: backendOffline, refetch: retryHealth } = useGetHealthQuery();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";

  useEffect(() => {
    const oauthError = searchParams.get("error");
    if (!oauthError) return;
    setServerError(OAUTH_ERRORS[oauthError] ?? authErrorMessage(oauthError, "No se pudo completar el inicio de sesión con Google."));
    const next = new URLSearchParams(searchParams);
    next.delete("error");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const onSubmit = async (values: Form) => {
    setServerError("");
    try {
      const { error } = await authClient.signIn.email({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      if (error) return setServerError(authErrorMessage(error, "Credenciales inválidas"));
      await dispatch(fetchSession());
      dispatch(pushToast("¡Bienvenido de nuevo!"));
      navigate(from, { replace: true });
    } catch {
      setServerError("No se pudo conectar con el servidor (verificá que el backend esté activo)");
    }
  };

  return (
    <div className="auth-wrap">
      <form
        className="card form"
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => { if (serverError) setServerError(""); }}
        noValidate
      >
        <div>
          <h2 style={{ margin: "0 0 4px" }}>Iniciar sesión</h2>
          <p className="muted small">Ingresá con tu cuenta para usar el asistente o administrar el catálogo.</p>
        </div>

        {backendOffline && (
          <div className="alert warning row between">
            <span>Sin conexión con el backend.</span>
            <button type="button" className="btn ghost sm" onClick={() => void retryHealth()}>Reintentar</button>
          </div>
        )}

        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="nombre@correo.com"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
        </label>
        {errors.email && <span className="error">{errors.email.message}</span>}

        <label>
          Contraseña
          <div className="input-group">
            <input
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <button type="button" className="input-action" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? "Ocultar" : "Ver"}
            </button>
          </div>
        </label>
        {errors.password && <span className="error">{errors.password.message}</span>}

        {serverError && <p className="error" role="alert">{serverError}</p>}

        <button className="btn" disabled={isSubmitting}>
          {isSubmitting ? "Ingresando…" : "Ingresar"}
        </button>

        <GoogleButton onError={setServerError} />

        <p className="muted small" style={{ textAlign: "center", marginTop: 4 }}>
          ¿No tenés cuenta? <Link to="/register">Registrate</Link>
        </p>
      </form>
    </div>
  );
}
