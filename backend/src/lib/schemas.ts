import { z } from "zod";
import { MUSCLE_GROUPS } from "../models/Exercise.js";
import { LEVELS } from "../models/Routine.js";

export const exerciseSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  description: z.string().trim().max(500).default(""),
  muscleGroup: z.enum(MUSCLE_GROUPS, { error: "Grupo muscular inválido" }),
  difficulty: z.number({ error: "La dificultad debe ser un número" }).int().min(1, "Mínimo 1").max(5, "Máximo 5"),
  requiresEquipment: z.boolean().default(false),
  imageUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\/.+/.test(v), "La URL de imagen debe comenzar con http:// o https://")
    .default(""),
  active: z.boolean().default(true),
});
export const exerciseUpdateSchema = exerciseSchema.partial();

export const routineSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(80),
  description: z.string().trim().max(500).default(""),
  level: z.enum(LEVELS, { error: "Nivel inválido" }),
  durationMinutes: z.number({ error: "La duración debe ser un número" }).int().min(5, "Mínimo 5 minutos").max(300, "Máximo 300 minutos"),
  featured: z.boolean().default(false),
  exercises: z.array(z.string().regex(/^[a-f\d]{24}$/i, "Id de ejercicio inválido")).default([]),
});
export const routineUpdateSchema = routineSchema.partial();

export function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 6));
  return { page, limit, skip: (page - 1) * limit };
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
