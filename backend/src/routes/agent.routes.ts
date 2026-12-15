import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";
import { Exercise } from "../models/Exercise.js";
import { Routine } from "../models/Routine.js";
import { escapeRegex } from "../lib/schemas.js";

export const agentRouter = Router();

const bodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) })).min(1).max(30),
});

const tools: Anthropic.Tool[] = [
  {
    name: "search_exercises",
    description: "Busca ejercicios activos por texto y/o grupo muscular.",
    input_schema: {
      type: "object",
      properties: {
        search: { type: "string", description: "Texto a buscar en el nombre" },
        muscleGroup: { type: "string", description: "pecho, espalda, piernas, hombros, brazos, core, cardio o cuerpo completo" },
      },
    },
  },
  {
    name: "search_routines",
    description: "Lista rutinas, opcionalmente filtradas por nivel (principiante, intermedio, avanzado). Incluye sus ejercicios.",
    input_schema: { type: "object", properties: { level: { type: "string" } } },
  },
];

async function runTool(name: string, input: Record<string, unknown>) {
  if (name === "search_exercises") {
    const filter: Record<string, unknown> = { active: true };
    if (typeof input.search === "string" && input.search) filter.name = { $regex: escapeRegex(input.search), $options: "i" };
    if (typeof input.muscleGroup === "string" && input.muscleGroup) filter.muscleGroup = input.muscleGroup;
    return Exercise.find(filter).limit(15).select("name muscleGroup difficulty requiresEquipment description").lean();
  }
  if (name === "search_routines") {
    const filter: Record<string, unknown> = {};
    if (typeof input.level === "string" && input.level) filter.level = input.level;
    return Routine.find(filter).limit(10).populate({ path: "exercises", match: { active: true }, select: "name muscleGroup" }).lean();
  }
  return { error: "Herramienta desconocida" };
}

agentRouter.post("/chat", requireAuth, async (req, res) => {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(503, "El agente no está configurado (falta ANTHROPIC_API_KEY)");
  const { messages } = bodySchema.parse(req.body);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const convo: Anthropic.MessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));

  for (let i = 0; i < 5; i++) {
    const response = await client.messages.create({
      model: env.AGENT_MODEL,
      max_tokens: 1024,
      system:
        "Sos el asistente de GymTracker. Respondé en español, de forma breve. Para responder usá SIEMPRE las herramientas y basate solo en los datos de la aplicación; si no hay datos, decilo.",
      tools,
      messages: convo,
    });
    if (response.stop_reason !== "tool_use") {
      const reply = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
      return res.json({ reply });
    }
    convo.push({ role: "assistant", content: response.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type === "tool_use") {
        const out = await runTool(block.name, block.input as Record<string, unknown>);
        results.push({ type: "tool_result", tool_use_id: block.id, content: JSON.stringify(out) });
      }
    }
    convo.push({ role: "user", content: results });
  }
  res.json({ reply: "No pude completar la consulta, probá reformularla." });
});
