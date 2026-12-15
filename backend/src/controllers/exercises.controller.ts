import type { Request, Response } from "express";
import { isValidObjectId, type QueryFilter } from "mongoose";
import { Exercise, type ExerciseDoc } from "../models/Exercise.js";
import { Routine } from "../models/Routine.js";
import { escapeRegex, exerciseSchema, exerciseUpdateSchema, parsePagination } from "../lib/schemas.js";
import { HttpError } from "../middleware/errors.js";

async function findOr404(id: string) {
  if (!isValidObjectId(id)) throw new HttpError(404, "Ejercicio no encontrado");
  const doc = await Exercise.findById(id);
  if (!doc) throw new HttpError(404, "Ejercicio no encontrado");
  return doc;
}

export async function list(req: Request, res: Response) {
  const { page, limit, skip } = parsePagination(req.query);
  const filter: QueryFilter<ExerciseDoc> = {};
  // Solo un admin puede ver los ejercicios dados de baja (?all=true).
  if (!(req.query.all === "true" && req.user?.role === "admin")) filter.active = true;
  if (typeof req.query.search === "string" && req.query.search) {
    filter.name = { $regex: escapeRegex(req.query.search), $options: "i" };
  }
  if (typeof req.query.muscleGroup === "string" && req.query.muscleGroup) {
    filter.muscleGroup = req.query.muscleGroup as ExerciseDoc["muscleGroup"];
  }
  if (req.query.requiresEquipment === "true") filter.requiresEquipment = true;
  if (req.query.requiresEquipment === "false") filter.requiresEquipment = false;
  if (req.query.active === "false" && req.user?.role === "admin") filter.active = false;
  if (req.query.active === "true") filter.active = true;
  const [data, total] = await Promise.all([
    Exercise.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Exercise.countDocuments(filter),
  ]);
  res.json({ data, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function getOne(req: Request, res: Response) {
  const doc = await findOr404(String(req.params.id));
  if (!doc.active && req.user?.role !== "admin") throw new HttpError(404, "Ejercicio no encontrado");
  res.json(doc);
}

export async function create(req: Request, res: Response) {
  const body = exerciseSchema.parse(req.body);
  if (await Exercise.exists({ name: body.name })) throw new HttpError(400, "Ya existe un ejercicio con ese nombre");
  res.status(201).json(await Exercise.create(body));
}

export async function update(req: Request, res: Response) {
  const doc = await findOr404(String(req.params.id));
  const body = exerciseUpdateSchema.parse(req.body);
  if (body.name && body.name !== doc.name) {
    if (await Exercise.exists({ name: body.name, _id: { $ne: doc._id } })) {
      throw new HttpError(400, "Ya existe un ejercicio con ese nombre");
    }
  }
  doc.set(body);
  await doc.save();
  res.json(doc);
}

/** Baja lógica por defecto (active=false). Con ?hard=true se elimina físicamente. */
export async function remove(req: Request, res: Response) {
  const doc = await findOr404(String(req.params.id));
  if (req.query.hard === "true") {
    await Routine.updateMany({ exercises: doc._id }, { $pull: { exercises: doc._id } });
    await doc.deleteOne();
    return res.json({ message: "Ejercicio eliminado definitivamente" });
  }
  doc.active = false;
  await doc.save();
  res.json({ message: "Ejercicio dado de baja" });
}
