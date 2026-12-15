import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "./authClient";
import type { Exercise, ExerciseInput, ListParams, Page, Routine, RoutineInput } from "./types";

const clean = (p: ListParams) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== ""));

// RTK Query: cachea los listados y los invalida tras cada alta/modificación/baja,
// de modo que el CRUD del panel se refleja de inmediato en la vista pública.
export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: `${API_URL}/api`, credentials: "include" }),
  tagTypes: ["Exercise", "Routine"],
  endpoints: (b) => ({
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
    chat: b.mutation<{ reply: string }, { messages: { role: "user" | "assistant"; content: string }[] }>({
      query: (body) => ({ url: "/agent/chat", method: "POST", body }),
    }),
  }),
});

export const {
  useGetExercisesQuery, useCreateExerciseMutation, useUpdateExerciseMutation, useDeleteExerciseMutation,
  useGetRoutinesQuery, useCreateRoutineMutation, useUpdateRoutineMutation, useDeleteRoutineMutation,
  useUploadImageMutation, useChatMutation,
} = api;

export function errorMessage(err: unknown): string {
  const e = err as { data?: { message?: string; errors?: { message: string }[] } };
  if (e?.data?.errors?.length) return e.data.errors.map((x) => x.message).join(". ");
  return e?.data?.message ?? "Ocurrió un error inesperado";
}
