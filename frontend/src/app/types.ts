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

export type RoutineSort = "recent" | "duration_asc" | "duration_desc" | "name";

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
  active?: boolean;
  muscleGroup?: string;
  requiresEquipment?: boolean;
  level?: string;
  featured?: boolean;
  minDuration?: number;
  maxDuration?: number;
  sort?: RoutineSort;
}

export interface HealthFeatures {
  googleAuth: boolean;
  uploads: boolean;
  agent: boolean;
}

export interface HealthStatus {
  status: string;
  features: HealthFeatures;
}

export interface AdminStats {
  exercisesTotal: number;
  exercisesActive: number;
  exercisesInactive: number;
  routinesTotal: number;
  routinesFeatured: number;
}
