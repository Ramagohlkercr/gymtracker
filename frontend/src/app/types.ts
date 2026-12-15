export const MUSCLE_GROUPS = ["pecho", "espalda", "piernas", "hombros", "brazos", "core", "cardio", "cuerpo completo"] as const;
export const LEVELS = ["principiante", "intermedio", "avanzado"] as const;

export interface Exercise {
  _id: string;
  name: string;
  description: string;
  muscleGroup: (typeof MUSCLE_GROUPS)[number];
  difficulty: number;
  requiresEquipment: boolean;
  imageUrl: string;
  active: boolean;
  createdAt: string;
}
export type ExerciseInput = Omit<Exercise, "_id" | "createdAt">;

export interface Routine {
  _id: string;
  name: string;
  description: string;
  level: (typeof LEVELS)[number];
  durationMinutes: number;
  featured: boolean;
  exercises: Exercise[];
  createdAt: string;
}
export interface RoutineInput {
  name: string;
  description: string;
  level: (typeof LEVELS)[number];
  durationMinutes: number;
  featured: boolean;
  exercises: string[];
}

export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  all?: boolean;
  muscleGroup?: string;
  level?: string;
}
