import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { authClient } from "../app/authClient";
import { useAppDispatch } from "../app/store";
import { fetchSession } from "../features/authSlice";

const schema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  email: z.string().min(1, "El email es obligatorio").email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});
type Form = z.infer<typeof schema>;

export default function Register() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });
  const [serverError, setServerError] = useState("");
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const onSubmit = async (values: Form) => {
    setServerError("");
    const { error } = await authClient.signUp.email(values);
    if (error) return setServerError(error.message ?? "No se pudo crear la cuenta");
    await dispatch(fetchSession());
    navigate("/", { replace: true });
  };

  return (
    <form className="card form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <h2>Crear cuenta</h2>
      <label>Nombre<input {...register("name")} /></label>
      {errors.name && <span className="error">{errors.name.message}</span>}
      <label>Email<input type="email" {...register("email")} /></label>
      {errors.email && <span className="error">{errors.email.message}</span>}
      <label>Contraseña<input type="password" {...register("password")} /></label>
      {errors.password && <span className="error">{errors.password.message}</span>}
      {serverError && <p className="error">{serverError}</p>}
      <button className="btn" disabled={isSubmitting}>Registrarme</button>
      <p className="muted">¿Ya tenés cuenta? <Link to="/login">Ingresá</Link></p>
    </form>
  );
}
