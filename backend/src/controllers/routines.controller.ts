import type { Request, Response } from "express";
import { isValidObjectId, type QueryFilter } from "mongoose";
import { Routine, type RoutineDoc } from "../models/Routine.js";
import { Exercise } from "../models/Exercise.js";
import { escapeRegex, parsePagination, routineSchema, routineUpdateSchema } from "../lib/schemas.js";
import { HttpError } from "../middleware/errors.js";

// Los ejercicios dados de baja no se muestran dentro de las rutinas.
const populateExercises = { path: "exercises", match: { active: true } };

const ROUTINE_SORT_OPTIONS: Record<string, Record<string, 1 | -1>> = {
  recent: { createdAt: -1 },
  duration_asc: { durationMinutes: 1, createdAt: -1 },
  duration_desc: { durationMinutes: -1, createdAt: -1 },
  name: { name: 1 },
};

async function assertExercisesExist(ids: string[] | undefined) {
  if (!ids?.length) return;
  const uniqueIds = [...new Set(ids)];
  const count = await Exercise.countDocuments({ _id: { $in: uniqueIds }, active: true });
  if (count !== uniqueIds.length) {
    throw new HttpError(400, "Alguno de los ejercicios no existe o está dado de baja");
  }
}

async function assertUniqueRoutineName(name: string, excludeId?: unknown) {
  const query: QueryFilter<RoutineDoc> = {
    name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
  };
  if (excludeId) query._id = { $ne: excludeId };
  if (await Routine.exists(query)) {
    throw new HttpError(400, "Ya existe una rutina con ese nombre");
  }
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
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    filter.name = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
  }
  if (typeof req.query.level === "string" && req.query.level) filter.level = req.query.level as RoutineDoc["level"];
  if (req.query.featured === "true") filter.featured = true;
  if (req.query.featured === "false") filter.featured = false;

  const minDuration = Number(req.query.minDuration);
  const maxDuration = Number(req.query.maxDuration);
  const durationFilter: { $gte?: number; $lte?: number } = {};
  if (Number.isFinite(minDuration) && minDuration > 0) durationFilter.$gte = minDuration;
  if (Number.isFinite(maxDuration) && maxDuration > 0) durationFilter.$lte = maxDuration;
  if (durationFilter.$gte !== undefined || durationFilter.$lte !== undefined) {
    filter.durationMinutes = durationFilter;
  }

  const sortKey = typeof req.query.sort === "string" ? req.query.sort : "recent";
  const sortOrder = ROUTINE_SORT_OPTIONS[sortKey] ?? ROUTINE_SORT_OPTIONS.recent;

  const [data, total] = await Promise.all([
    Routine.find(filter).populate(populateExercises).sort(sortOrder).skip(skip).limit(limit),
    Routine.countDocuments(filter),
  ]);
  res.json({ data, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function getOne(req: Request, res: Response) {
  res.json(await findOr404(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  const body = routineSchema.parse(req.body);
  const exercises = [...new Set(body.exercises)];
  await Promise.all([assertUniqueRoutineName(body.name), assertExercisesExist(exercises)]);
  const doc = await Routine.create({ ...body, exercises });
  res.status(201).json(await doc.populate(populateExercises));
}

export async function update(req: Request, res: Response) {
  const doc = await findOr404(String(req.params.id));
  const body = routineUpdateSchema.parse(req.body);
  const exercises = body.exercises ? [...new Set(body.exercises)] : undefined;
  await Promise.all([
    body.name && body.name.toLowerCase() !== doc.name.toLowerCase()
      ? assertUniqueRoutineName(body.name, doc._id)
      : Promise.resolve(),
    assertExercisesExist(exercises),
  ]);
  doc.set({ ...body, ...(exercises ? { exercises } : {}) });
  await doc.save();
  res.json(await doc.populate(populateExercises));
}

/** Baja física: se elimina el documento. */
export async function remove(req: Request, res: Response) {
  const doc = await findOr404(String(req.params.id));
  await doc.deleteOne();
  res.json({ message: "Rutina eliminada" });
}
