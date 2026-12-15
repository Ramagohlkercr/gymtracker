// Carga datos de ejemplo y crea los usuarios de prueba (admin y user).
// Uso: npm run seed   (variables opcionales: SEED_ADMIN_PASSWORD, SEED_USER_PASSWORD)
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { auth, mongoClient } from "../lib/auth.js";
import { Exercise } from "../models/Exercise.js";
import { Routine } from "../models/Routine.js";

await mongoose.connect(env.MONGODB_URI);

const exercises = [
  { name: "Sentadilla", muscleGroup: "piernas", difficulty: 2, requiresEquipment: false, description: "Flexión de rodillas manteniendo la espalda recta." },
  { name: "Press de banca", muscleGroup: "pecho", difficulty: 3, requiresEquipment: true, description: "Empuje horizontal con barra." },
  { name: "Dominadas", muscleGroup: "espalda", difficulty: 4, requiresEquipment: true, description: "Tracción vertical con el peso corporal." },
  { name: "Flexiones", muscleGroup: "pecho", difficulty: 2, requiresEquipment: false, description: "Empuje con el peso corporal." },
  { name: "Plancha", muscleGroup: "core", difficulty: 2, requiresEquipment: false, description: "Isométrico de abdomen y zona media." },
  { name: "Peso muerto", muscleGroup: "espalda", difficulty: 4, requiresEquipment: true, description: "Levantamiento de barra desde el suelo." },
  { name: "Press militar", muscleGroup: "hombros", difficulty: 3, requiresEquipment: true, description: "Empuje vertical con barra o mancuernas." },
  { name: "Curl de bíceps", muscleGroup: "brazos", difficulty: 1, requiresEquipment: true, description: "Flexión de codo con mancuernas." },
  { name: "Burpees", muscleGroup: "cuerpo completo", difficulty: 4, requiresEquipment: false, description: "Ejercicio dinámico de alta intensidad." },
  { name: "Trote continuo", muscleGroup: "cardio", difficulty: 2, requiresEquipment: false, description: "Carrera a ritmo constante." },
  { name: "Zancadas", muscleGroup: "piernas", difficulty: 2, requiresEquipment: false, description: "Paso largo alternado trabajando cuádriceps y glúteos." },
  { name: "Fondos en paralelas", muscleGroup: "brazos", difficulty: 3, requiresEquipment: true, description: "Trabajo focalizado de tríceps y pecho inferior." },
];
for (const e of exercises) await Exercise.updateOne({ name: e.name }, { $setOnInsert: e }, { upsert: true });

const byName = async (...names: string[]) => (await Exercise.find({ name: { $in: names } })).map((e) => e._id);
const routines = [
  { name: "Full body principiante", level: "principiante", durationMinutes: 40, featured: true, description: "Rutina de cuerpo completo para empezar.", exercises: await byName("Sentadilla", "Flexiones", "Plancha", "Trote continuo") },
  { name: "Empuje y tracción", level: "intermedio", durationMinutes: 60, featured: true, description: "Fuerza de tren superior.", exercises: await byName("Press de banca", "Dominadas", "Press militar", "Curl de bíceps") },
  { name: "Fuerza avanzada", level: "avanzado", durationMinutes: 75, featured: false, description: "Levantamientos básicos pesados.", exercises: await byName("Sentadilla", "Peso muerto", "Press de banca", "Dominadas") },
  { name: "HIIT express", level: "intermedio", durationMinutes: 20, featured: false, description: "Intervalos de alta intensidad.", exercises: await byName("Burpees", "Flexiones", "Plancha") },
  { name: "Piernas y core en casa", level: "principiante", durationMinutes: 35, featured: true, description: "Tren inferior y zona media sin necesidad de máquinas.", exercises: await byName("Sentadilla", "Zancadas", "Plancha") },
];
for (const r of routines) await Routine.updateOne({ name: r.name }, { $setOnInsert: r }, { upsert: true });

const users = [
  { name: "Admin", email: "admin@gymtracker.test", password: process.env.SEED_ADMIN_PASSWORD ?? "Admin1234!", role: "admin" },
  { name: "Usuario Demo", email: "user@gymtracker.test", password: process.env.SEED_USER_PASSWORD ?? "User1234!", role: "user" },
];
const userCol = mongoClient.db().collection("user");
for (const u of users) {
  if (!(await userCol.findOne({ email: u.email }))) {
    await auth.api.signUpEmail({ body: { name: u.name, email: u.email, password: u.password } });
  }
  await userCol.updateOne({ email: u.email }, { $set: { role: u.role } });
}

console.log("Seed completo. Usuarios: admin@gymtracker.test (admin) y user@gymtracker.test (user)");
await mongoose.disconnect();
await mongoClient.close();
