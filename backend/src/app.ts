import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import { env } from "./config/env.js";
import { attachSession } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { exercisesRouter } from "./routes/exercises.routes.js";
import { routinesRouter } from "./routes/routines.routes.js";
import { uploadsRouter } from "./routes/uploads.routes.js";
import { agentRouter } from "./routes/agent.routes.js";
import { swaggerSpec } from "./lib/swagger.js";

export const app = express();

app.set("trust proxy", 1);
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));

// Better Auth debe montarse ANTES de express.json().
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec as object));
app.use(attachSession);
app.use("/api/exercises", exercisesRouter);
app.use("/api/routines", routinesRouter);
app.use("/api/uploads", uploadsRouter);
app.use("/api/agent", agentRouter);
app.use(notFound);
app.use(errorHandler);
