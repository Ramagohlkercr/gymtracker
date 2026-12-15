import { Router } from "express";
import * as c from "../controllers/exercises.controller.js";
import { requireAdmin } from "../middleware/auth.js";

export const exercisesRouter = Router();
exercisesRouter.get("/", c.list);
exercisesRouter.get("/:id", c.getOne);
exercisesRouter.post("/", requireAdmin, c.create);
exercisesRouter.put("/:id", requireAdmin, c.update);
exercisesRouter.patch("/:id", requireAdmin, c.update);
exercisesRouter.delete("/:id", requireAdmin, c.remove);
