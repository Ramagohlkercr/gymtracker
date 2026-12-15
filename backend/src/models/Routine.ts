import { Schema, model, type InferSchemaType } from "mongoose";

export const LEVELS = ["principiante", "intermedio", "avanzado"] as const;

// Texto, número, booleano, fecha y referencias. Baja FÍSICA (se elimina el documento).
const routineSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    level: { type: String, enum: LEVELS, required: true },
    durationMinutes: { type: Number, min: 5, max: 300, required: true },
    featured: { type: Boolean, default: false },
    exercises: [{ type: Schema.Types.ObjectId, ref: "Exercise" }],
  },
  { timestamps: true },
);

export type RoutineDoc = InferSchemaType<typeof routineSchema>;
export const Routine = model("Routine", routineSchema);
