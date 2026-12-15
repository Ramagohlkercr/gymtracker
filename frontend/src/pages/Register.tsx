import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { authErrorMessage, useGetHealthQuery } from "../app/api";
import { authClient } from "../app/authClient";
import { useAppDispatch } from "../app/store";
import { GoogleButton } from "../components/GoogleButton";
import { fetchSession } from "../features/authSlice";
import { pushToast } from "../features/toastSlice";

const schema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(60, "Máximo 60 caracteres"),
  email: z.string().trim().min(1, "El email es obligatorio").email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128, "Máximo 128 caracteres"),
});
type Form = z.infer<typeof schema>;

export default function Register() {
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { isError: backendOffline, refetch: retryHealth } = useGetHealthQuery();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const passwordValue = watch("password") ?? "";

  const onSubmit = async (values: Form) => {
    setServerError("");
    try {
      const { error } = await authClient.signUp.email({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      if (error) return setServerError(authErrorMessage(error, "No se pudo crear la cuenta"));
      await dispatch(fetchSession());
      dispatch(pushToast("Cuenta creada correctamente"));
      navigate("/", { replace: true });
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
          <h2 style={{ margin: "0 0 4px" }}>Crear cuenta</h2>
          <p className="muted small">Todo usuario registrado recibe acceso inmediato al asistente conversacional.</p>
        </div>

        {backendOffline && (
          <div className="alert warning row between">
            <span>Sin conexión con el backend.</span>
            <button type="button" className="btn ghost sm" onClick={() => void retryHealth()}>Reintentar</button>
          </div>
        )}

        <label>
          Nombre
          <input
            autoComplete="name"
            autoFocus
            placeholder="Tu nombre"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
        </label>
        {errors.name && <span className="error">{errors.name.message}</span>}

        <label>
          Email
          <input
            type="email"
            autoComplete="email"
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
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <button type="button" className="input-action" onClick={() => setShowPassword((v) => !v)}>
              {showPassword ? "Ocultar" : "Ver"}
            </button>
          </div>
          <span className="muted small" style={{ color: passwordValue.length >= 8 ? "var(--success)" : undefined }}>
            {passwordValue.length >= 8 ? "✓ Longitud válida" : `${passwordValue.length}/8 caracteres mínimos`}
          </span>
        </label>
        {errors.password && <span className="error">{errors.password.message}</span>}

        {serverError && <p className="error" role="alert">{serverError}</p>}

        <button className="btn" disabled={isSubmitting}>
          {isSubmitting ? "Creando cuenta…" : "Registrarme"}
        </button>

        <GoogleButton onError={setServerError} />

        <p className="muted small" style={{ textAlign: "center", marginTop: 4 }}>
          ¿Ya tenés cuenta? <Link to="/login">Ingresá</Link>
        </p>
      </form>
    </div>
  );
}
