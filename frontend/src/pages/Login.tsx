import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authClient } from "../app/authClient";
import { useAppDispatch } from "../app/store";
import { fetchSession } from "../features/authSlice";

const schema = z.object({
  email: z.string().min(1, "El email es obligatorio").email("Email inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});
type Form = z.infer<typeof schema>;

export default function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });
  const [serverError, setServerError] = useState("");
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";

  const onSubmit = async (values: Form) => {
    setServerError("");
    const { error } = await authClient.signIn.email(values);
    if (error) return setServerError("Credenciales inválidas");
    await dispatch(fetchSession());
    navigate(from, { replace: true });
  };

  const google = () => authClient.signIn.social({ provider: "google", callbackURL: window.location.origin });

  return (
    <form className="card form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <h2>Iniciar sesión</h2>
      <label>Email<input type="email" {...register("email")} /></label>
      {errors.email && <span className="error">{errors.email.message}</span>}
      <label>Contraseña<input type="password" {...register("password")} /></label>
      {errors.password && <span className="error">{errors.password.message}</span>}
      {serverError && <p className="error">{serverError}</p>}
      <button className="btn" disabled={isSubmitting}>Ingresar</button>
      <button type="button" className="btn secondary" onClick={google}>Continuar con Google</button>
      <p className="muted">¿No tenés cuenta? <Link to="/register">Registrate</Link></p>
    </form>
  );
}
