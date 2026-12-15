import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { clearSession } from "../features/authSlice";
import { pushToast } from "../features/toastSlice";
import { API_URL } from "./authClient";
import type { AdminStats, Exercise, ExerciseInput, HealthStatus, ListParams, Page, Routine, RoutineInput } from "./types";

const clean = (p: ListParams) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ""));

const rawBaseQuery = fetchBaseQuery({ baseUrl: `${API_URL}/api`, credentials: "include" });

// Si el backend devuelve 401 mientras el cliente creía tener sesión (ej. sesión revocada),
// sincroniza Redux automáticamente para redirigir rutas protegidas a /login.
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401) {
    const state = api.getState() as { auth?: { user?: unknown } };
    if (state.auth?.user) {
      api.dispatch(clearSession());
      api.dispatch(pushToast("Tu sesión expiró o fue revocada. Ingresá nuevamente.", "info"));
    }
  }
  return result;
};

// RTK Query: cachea los listados y los invalida tras cada alta/modificación/baja,
// de modo que el CRUD del panel se refleja de inmediato en la vista pública.
export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Exercise", "Routine"],
  endpoints: (b) => ({
    getHealth: b.query<HealthStatus, void>({
      query: () => "/health",
      keepUnusedDataFor: 300,
    }),
    getAdminStats: b.query<AdminStats, void>({
      query: () => "/stats",
      providesTags: ["Exercise", "Routine"],
    }),
    getExercises: b.query<Page<Exercise>, ListParams | void>({
      query: (p) => ({ url: "/exercises", params: clean(p ?? {}) }),
      providesTags: ["Exercise"],
    }),
    createExercise: b.mutation<Exercise, ExerciseInput>({
      query: (body) => ({ url: "/exercises", method: "POST", body }),
      invalidatesTags: ["Exercise", "Routine"],
    }),
    updateExercise: b.mutation<Exercise, { id: string; body: Partial<ExerciseInput> }>({
      query: ({ id, body }) => ({ url: `/exercises/${id}`, method: "PUT", body }),
      invalidatesTags: ["Exercise", "Routine"],
    }),
    deleteExercise: b.mutation<{ message: string }, { id: string; hard?: boolean }>({
      query: ({ id, hard }) => ({ url: `/exercises/${id}`, method: "DELETE", params: hard ? { hard: true } : undefined }),
      invalidatesTags: ["Exercise", "Routine"],
    }),
    getRoutines: b.query<Page<Routine>, ListParams | void>({
      query: (p) => ({ url: "/routines", params: clean(p ?? {}) }),
      providesTags: ["Routine"],
    }),
    createRoutine: b.mutation<Routine, RoutineInput>({
      query: (body) => ({ url: "/routines", method: "POST", body }),
      invalidatesTags: ["Routine"],
    }),
    updateRoutine: b.mutation<Routine, { id: string; body: Partial<RoutineInput> }>({
      query: ({ id, body }) => ({ url: `/routines/${id}`, method: "PUT", body }),
      invalidatesTags: ["Routine"],
    }),
    deleteRoutine: b.mutation<{ message: string }, string>({
      query: (id) => ({ url: `/routines/${id}`, method: "DELETE" }),
      invalidatesTags: ["Routine"],
    }),
    uploadImage: b.mutation<{ url: string }, File>({
      query: (file) => {
        const body = new FormData();
        body.append("image", file);
        return { url: "/uploads", method: "POST", body };
      },
    }),
    chat: b.mutation<{ reply: string; toolsUsed?: string[] }, { messages: { role: "user" | "assistant"; content: string }[] }>({
      query: (body) => ({ url: "/agent/chat", method: "POST", body }),
    }),
  }),
});

export const {
  useGetHealthQuery, useGetAdminStatsQuery,
  useGetExercisesQuery, useCreateExerciseMutation, useUpdateExerciseMutation, useDeleteExerciseMutation,
  useGetRoutinesQuery, useCreateRoutineMutation, useUpdateRoutineMutation, useDeleteRoutineMutation,
  useUploadImageMutation, useChatMutation,
} = api;

export function errorMessage(err: unknown): string {
  const e = err as { status?: string | number; data?: { message?: string; errors?: { message: string }[] } };
  if (e?.status === "FETCH_ERROR") return "No se pudo conectar con el servidor. Verificá que el backend esté activo.";
  if (e?.status === "TIMEOUT_ERROR") return "El servidor tardó demasiado en responder. Intentá nuevamente.";
  if (e?.data?.errors?.length) return e.data.errors.map((x) => x.message).join(". ");
  return e?.data?.message ?? "Ocurrió un error inesperado";
}

const AUTH_ERRORS: Record<string, string> = {
  USER_ALREADY_EXISTS: "Ya existe una cuenta registrada con ese email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya existe una cuenta registrada con ese email",
  INVALID_EMAIL_OR_PASSWORD: "Email o contraseña incorrectos",
  INVALID_EMAIL: "Ingresá un email válido",
  PASSWORD_TOO_SHORT: "La contraseña debe tener al menos 8 caracteres",
  "User already exists": "Ya existe una cuenta registrada con ese email",
  "User already exists. Use another email.": "Ya existe una cuenta registrada con ese email",
  "Invalid email or password": "Email o contraseña incorrectos",
  "Invalid email": "Ingresá un email válido",
  "Password is too short": "La contraseña debe tener al menos 8 caracteres",
  "Failed to fetch": "No se pudo conectar con el servidor (verificá que el backend esté activo)",
  "NetworkError when attempting to fetch resource.": "No se pudo conectar con el servidor (verificá que el backend esté activo)",
};

export function authErrorMessage(
  errOrMsg?: string | { message?: string | null; code?: string | null } | null,
  fallback = "No se pudo completar la operación",
): string {
  if (!errOrMsg) return fallback;
  if (typeof errOrMsg === "string") return AUTH_ERRORS[errOrMsg] ?? errOrMsg;
  if (errOrMsg.code && AUTH_ERRORS[errOrMsg.code]) return AUTH_ERRORS[errOrMsg.code];
  if (errOrMsg.message && AUTH_ERRORS[errOrMsg.message]) return AUTH_ERRORS[errOrMsg.message];
  return errOrMsg.message ?? fallback;
}
