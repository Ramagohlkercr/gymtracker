import { Router } from "express";
import * as c from "../controllers/routines.controller.js";
import { requireAdmin } from "../middleware/auth.js";

export const routinesRouter = Router();
routinesRouter.get("/", c.list);
routinesRouter.get("/:id", c.getOne);
routinesRouter.post("/", requireAdmin, c.create);
routinesRouter.put("/:id", requireAdmin, c.update);
routinesRouter.patch("/:id", requireAdmin, c.update);
routinesRouter.delete("/:id", requireAdmin, c.remove);
