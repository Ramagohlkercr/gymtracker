import { Schema, model, type InferSchemaType } from "mongoose";

export const MUSCLE_GROUPS = ["pecho", "espalda", "piernas", "hombros", "brazos", "core", "cardio", "cuerpo completo"] as const;

// Texto, número, booleano y fecha (timestamps). Baja LÓGICA mediante "active".
const exerciseSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, trim: true, default: "" },
    muscleGroup: { type: String, enum: MUSCLE_GROUPS, required: true },
    difficulty: { type: Number, min: 1, max: 5, required: true },
    requiresEquipment: { type: Boolean, default: false },
    imageUrl: { type: String, default: "" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type ExerciseDoc = InferSchemaType<typeof exerciseSchema>;
export const Exercise = model("Exercise", exerciseSchema);
