import type { Request, Response } from "express";
import { isValidObjectId, type QueryFilter } from "mongoose";
import { Routine, type RoutineDoc } from "../models/Routine.js";
import { Exercise } from "../models/Exercise.js";
import { escapeRegex, parsePagination, routineSchema, routineUpdateSchema } from "../lib/schemas.js";
import { HttpError } from "../middleware/errors.js";

// Los ejercicios dados de baja no se muestran dentro de las rutinas.
const populateExercises = { path: "exercises", match: { active: true } };

async function assertExercisesExist(ids: string[] | undefined) {
  if (!ids?.length) return;
  const count = await Exercise.countDocuments({ _id: { $in: ids } });
  if (count !== new Set(ids).size) throw new HttpError(400, "Alguno de los ejercicios no existe");
}

async function findOr404(id: string) {
  if (!isValidObjectId(id)) throw new HttpError(404, "Rutina no encontrada");
  const doc = await Routine.findById(id).populate(populateExercises);
  if (!doc) throw new HttpError(404, "Rutina no encontrada");
  return doc;
}

export async function list(req: Request, res: Response) {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: QueryFilter<RoutineDoc> = {};
  if (typeof req.query.search === "string" && req.query.search) {
    filter.name = { $regex: escapeRegex(req.query.search), $options: "i" };
  }
  if (typeof req.query.level === "string" && req.query.level) filter.level = req.query.level as RoutineDoc["level"];
  if (req.query.featured === "true") filter.featured = true;
  const [data, total] = await Promise.all([
    Routine.find(filter).populate(populateExercises).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Routine.countDocuments(filter),
  ]);
  res.json({ data, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function getOne(req: Request, res: Response) {
  res.json(await findOr404(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  const body = routineSchema.parse(req.body);
  await assertExercisesExist(body.exercises);
  const doc = await Routine.create(body);
  res.status(201).json(await doc.populate(populateExercises));
}

export async function update(req: Request, res: Response) {
  const doc = await findOr404(String(req.params.id));
  const body = routineUpdateSchema.parse(req.body);
  await assertExercisesExist(body.exercises);
  doc.set(body);
  await doc.save();
  res.json(await doc.populate(populateExercises));
}

/** Baja física: se elimina el documento. */
export async function remove(req: Request, res: Response) {
  const doc = await findOr404(String(req.params.id));
  await doc.deleteOne();
  res.json({ message: "Rutina eliminada" });
}
