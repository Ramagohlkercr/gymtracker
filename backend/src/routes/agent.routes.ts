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

const SYSTEM_PROMPT = [
  "Sos el Coach de GymTracker. Hablás en español rioplatense natural, directo, motivador y profesional, como un preparador físico real (evitá sonar robótico o repetir frases hechas como 'Aquí tenés las mejores opciones disponibles').",
  "Usá SIEMPRE las herramientas disponibles y basate únicamente en los datos reales del catálogo (si no hay resultados exactos, decilo sin rodeos y proponé la mejor alternativa real de la base).",
  "Formato obligatorio:",
  "- NUNCA uses asteriscos (*) para listas ni dejes asteriscos sueltos; usá siempre guiones (-) o listas numeradas (1.).",
  "- No pongas saltos de línea dentro de **negritas** y no listes los atributos como ficha técnica repetitiva ('Grupo muscular:', 'Dificultad:', 'Requiere equipo:' uno debajo del otro).",
  "- Integrá los datos en líneas fluidas y claras, por ejemplo: `- **Plancha** (Core, dificultad 2/5, sin equipo): trabajo isométrico clave para estabilizar la zona media.`",
  "- Separá secciones con encabezados breves (`###`) y cerrá con una guía práctica corta y accionable (entrada en calor, orden sugerido o descansos reales según la rutina).",
].join("\n");

const bodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) })).min(1).max(30),
});

const tools: Anthropic.Tool[] = [
  {
    name: "search_exercises",
    description: "Busca ejercicios activos por texto, grupo muscular y/o si requieren equipo.",
    input_schema: {
      type: "object",
      properties: {
        search: { type: "string", description: "Texto a buscar en el nombre" },
        muscleGroup: { type: "string", description: "pecho, espalda, piernas, hombros, brazos, core, cardio o cuerpo completo" },
        requiresEquipment: { type: "boolean", description: "true si requiere equipo, false si no requiere equipo" },
      },
    },
  },
  {
    name: "search_routines",
    description: "Lista rutinas, opcionalmente filtradas por texto, nivel (principiante, intermedio, avanzado) o si son destacadas. Incluye sus ejercicios.",
    input_schema: {
      type: "object",
      properties: {
        search: { type: "string", description: "Texto a buscar en el nombre de la rutina" },
        level: { type: "string", description: "principiante, intermedio o avanzado" },
        featured: { type: "boolean", description: "true para listar solo rutinas destacadas" },
      },
    },
  },
  {
    name: "recommend_routine",
    description: "Recomienda rutinas filtrando por duración máxima en minutos, nivel y/o si son aptas sin equipamiento.",
    input_schema: {
      type: "object",
      properties: {
        maxDurationMinutes: { type: "number", description: "Duración máxima disponible en minutos" },
        level: { type: "string", description: "principiante, intermedio o avanzado" },
        withoutEquipment: { type: "boolean", description: "Si es true, prioriza rutinas cuyos ejercicios no requieran equipo" },
      },
    },
  },
];

async function runTool(name: string, input: Record<string, unknown>) {
  if (name === "search_exercises") {
    const filter: Record<string, unknown> = { active: true };
    if (typeof input.search === "string" && input.search) filter.name = { $regex: escapeRegex(input.search), $options: "i" };
    if (typeof input.muscleGroup === "string" && input.muscleGroup) filter.muscleGroup = input.muscleGroup;
    if (typeof input.requiresEquipment === "boolean") filter.requiresEquipment = input.requiresEquipment;
    return Exercise.find(filter).limit(15).select("name muscleGroup difficulty requiresEquipment description").lean();
  }
  if (name === "search_routines") {
    const filter: Record<string, unknown> = {};
    if (typeof input.search === "string" && input.search.trim()) {
      filter.name = { $regex: escapeRegex(input.search.trim()), $options: "i" };
    }
    if (typeof input.level === "string" && input.level) filter.level = input.level;
    if (typeof input.featured === "boolean") filter.featured = input.featured;
    return Routine.find(filter)
      .sort({ featured: -1, createdAt: -1 })
      .limit(10)
      .populate({ path: "exercises", match: { active: true }, select: "name muscleGroup difficulty requiresEquipment description" })
      .lean();
  }
  if (name === "recommend_routine") {
    const filter: Record<string, unknown> = {};
    if (typeof input.level === "string" && input.level) filter.level = input.level;
    if (typeof input.maxDurationMinutes === "number" && input.maxDurationMinutes > 0) {
      filter.durationMinutes = { $lte: input.maxDurationMinutes };
    }
    const list = await Routine.find(filter)
      .sort({ featured: -1, durationMinutes: 1 })
      .limit(input.withoutEquipment === true ? 25 : 10)
      .populate<{ exercises: { name: string; muscleGroup: string; difficulty: number; requiresEquipment: boolean; description: string }[] }>({
        path: "exercises",
        match: { active: true },
        select: "name muscleGroup difficulty requiresEquipment description",
      })
      .lean();
    if (input.withoutEquipment === true) {
      return list.filter((r) => r.exercises.length > 0 && r.exercises.every((e) => !e.requiresEquipment)).slice(0, 10);
    }
    return list;
  }
  return { error: "Herramienta desconocida" };
}

interface GeminiPart {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: { result: unknown } };
}
interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

async function runWithGemini(messages: { role: "user" | "assistant"; content: string }[]) {
  const declarations = tools.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.input_schema,
  }));
  const contents: GeminiContent[] = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  const toolsUsed = new Set<string>();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`;

  for (let i = 0; i < 5; i++) {
    let resp: Response | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      resp = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY! },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          tools: [{ functionDeclarations: declarations }],
          generationConfig: { maxOutputTokens: 1600, temperature: 0.4 },
          contents,
        }),
      });
      if (resp.ok || (resp.status !== 429 && resp.status < 500)) break;
      await new Promise((r) => setTimeout(r, 700));
    }
    if (!resp || !resp.ok) {
      const errBody = await resp?.text().catch(() => "") ?? "";
      console.error("Error de Gemini API:", resp?.status, errBody);
      throw new HttpError(502, "No se pudo consultar al modelo de IA en este momento");
    }
    const data = (await resp.json()) as { candidates?: { content?: GeminiContent }[] };
    const modelContent = data.candidates?.[0]?.content;
    const parts = modelContent?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall);
    if (calls.length === 0) {
      const reply = parts.flatMap((p) => (p.text ? [p.text] : [])).join("\n").trim();
      return { reply: reply || "No pude generar una respuesta.", toolsUsed: [...toolsUsed] };
    }
    contents.push({ role: "model", parts });
    const responses: GeminiPart[] = [];
    for (const p of calls) {
      const fc = p.functionCall!;
      toolsUsed.add(fc.name);
      const out = await runTool(fc.name, fc.args ?? {});
      responses.push({ functionResponse: { name: fc.name, response: { result: out } } });
    }
    contents.push({ role: "user", parts: responses });
  }
  return { reply: "No pude completar la consulta, probá reformularla.", toolsUsed: [...toolsUsed] };
}

async function runWithAnthropic(messages: { role: "user" | "assistant"; content: string }[]) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const convo: Anthropic.MessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));
  const toolsUsed = new Set<string>();

  for (let i = 0; i < 5; i++) {
    let response: Anthropic.Message;
    try {
      response = await client.messages.create({
        model: env.AGENT_MODEL,
        max_tokens: 1600,
        system: SYSTEM_PROMPT,
        tools,
        messages: convo,
      });
    } catch (err) {
      console.error("Error del agente LLM:", err);
      throw new HttpError(502, "No se pudo consultar al modelo de IA en este momento");
    }
    if (response.stop_reason !== "tool_use") {
      const reply = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
      return { reply, toolsUsed: [...toolsUsed] };
    }
    convo.push({ role: "assistant", content: response.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type === "tool_use") {
        toolsUsed.add(block.name);
        const out = await runTool(block.name, block.input as Record<string, unknown>);
        results.push({ type: "tool_result", tool_use_id: block.id, content: JSON.stringify(out) });
      }
    }
    convo.push({ role: "user", content: results });
  }
  return { reply: "No pude completar la consulta, probá reformularla.", toolsUsed: [...toolsUsed] };
}

agentRouter.post("/chat", requireAuth, async (req, res) => {
  if (!env.GEMINI_API_KEY && !env.ANTHROPIC_API_KEY) {
    throw new HttpError(503, "El agente no está configurado (falta GEMINI_API_KEY o ANTHROPIC_API_KEY)");
  }
  const { messages } = bodySchema.parse(req.body);
  const result = env.GEMINI_API_KEY ? await runWithGemini(messages) : await runWithAnthropic(messages);
  res.json(result);
});
