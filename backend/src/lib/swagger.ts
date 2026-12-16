// Especificación Swagger 2.0 de la API (servida en /api/docs).
const idParam = { name: "id", in: "path", required: true, type: "string", description: "Identificador (ObjectId)" };
const pageParams = [
  { name: "page", in: "query", type: "integer", default: 1 },
  { name: "limit", in: "query", type: "integer", default: 6, maximum: 50 },
  { name: "search", in: "query", type: "string" },
];
const errs = {
  400: { description: "Datos inválidos" },
  401: { description: "Sin sesión" },
  403: { description: "Sin permisos (se requiere rol admin)" },
  404: { description: "Recurso inexistente" },
};
const secured = [{ cookieAuth: [] }];

function crud(tag: string, path: string, def: string, extraList: object[] = [], extraDelete: object[] = []) {
  const body = { name: "body", in: "body", required: true, schema: { $ref: `#/definitions/${def}` } };
  return {
    [path]: {
      get: { tags: [tag], summary: `Listar (paginado)`, parameters: [...pageParams, ...extraList], responses: { 200: { description: "Página de resultados" } } },
      post: { tags: [tag], summary: "Crear", security: secured, parameters: [body], responses: { 201: { description: "Creado", schema: { $ref: `#/definitions/${def}` } }, 400: errs[400], 401: errs[401], 403: errs[403] } },
    },
    [`${path}/{id}`]: {
      get: { tags: [tag], summary: "Obtener por id", parameters: [idParam], responses: { 200: { description: "OK", schema: { $ref: `#/definitions/${def}` } }, 404: errs[404] } },
      put: { tags: [tag], summary: "Modificar", security: secured, parameters: [idParam, body], responses: { 200: { description: "OK" }, 400: errs[400], 401: errs[401], 403: errs[403], 404: errs[404] } },
      patch: { tags: [tag], summary: "Modificar parcialmente", security: secured, parameters: [idParam, body], responses: { 200: { description: "OK" }, 400: errs[400], 401: errs[401], 403: errs[403], 404: errs[404] } },
      delete: { tags: [tag], summary: tag === "Exercises" ? "Baja lógica (?hard=true para baja física)" : "Baja física", security: secured, parameters: [idParam, ...extraDelete], responses: { 200: { description: "OK" }, 401: errs[401], 403: errs[403], 404: errs[404] } },
    },
  };
}

export const swaggerSpec = {
  swagger: "2.0",
  info: { title: "GymTracker API", version: "1.0.0", description: "API REST de ejercicios y rutinas. La autenticación usa cookie de sesión (Better Auth, rutas /api/auth/*)." },
  basePath: "/",
  schemes: ["http", "https"],
  consumes: ["application/json"],
  produces: ["application/json"],
  securityDefinitions: { cookieAuth: { type: "apiKey", in: "header", name: "Cookie", description: "Cookie de sesión de Better Auth" } },
  tags: [{ name: "Health" }, { name: "Exercises" }, { name: "Routines" }, { name: "Uploads" }, { name: "Agent" }, { name: "Auth" }, { name: "Admin" }],
  paths: {
    "/api/health": {
      get: { tags: ["Health"], summary: "Estado del servidor y capacidades opcionales", responses: { 200: { description: "OK" } } },
    },
    "/api/stats": {
      get: { tags: ["Admin"], summary: "Métricas resumen del catálogo (admin)", security: secured, responses: { 200: { description: "Totales de ejercicios y rutinas" }, 401: errs[401], 403: errs[403] } },
    },
    ...crud(
      "Exercises",
      "/api/exercises",
      "Exercise",
      [
        { name: "muscleGroup", in: "query", type: "string" },
        { name: "requiresEquipment", in: "query", type: "boolean" },
        { name: "all", in: "query", type: "boolean", description: "Solo admin: incluye ejercicios dados de baja" },
        { name: "active", in: "query", type: "boolean", description: "Filtrar por estado activo/inactivo (inactivos solo admin)" },
      ],
      [{ name: "hard", in: "query", type: "boolean", description: "Si es true realiza baja física definitiva" }],
    ),
    ...crud("Routines", "/api/routines", "Routine", [
      { name: "level", in: "query", type: "string", enum: ["principiante", "intermedio", "avanzado"] },
      { name: "featured", in: "query", type: "boolean", description: "Filtrar por rutinas destacadas o no destacadas" },
      { name: "minDuration", in: "query", type: "integer", description: "Duración mínima en minutos" },
      { name: "maxDuration", in: "query", type: "integer", description: "Duración máxima en minutos" },
      {
        name: "sort",
        in: "query",
        type: "string",
        enum: ["recent", "duration_asc", "duration_desc", "name"],
        description: "Ordenamiento de resultados",
      },
    ]),
    "/api/uploads": {
      post: { tags: ["Uploads"], summary: "Subir imagen a S3/R2 (admin)", security: secured, consumes: ["multipart/form-data"], parameters: [{ name: "image", in: "formData", type: "file", required: true }], responses: { 201: { description: "URL pública", schema: { type: "object", properties: { url: { type: "string" } } } }, 400: errs[400], 401: errs[401], 403: errs[403] } },
    },
    "/api/agent/chat": {
      post: { tags: ["Agent"], summary: "Chat con el agente LLM", security: secured, parameters: [{ name: "body", in: "body", required: true, schema: { type: "object", properties: { messages: { type: "array", items: { type: "object", properties: { role: { type: "string", enum: ["user", "assistant"] }, content: { type: "string" } } } } } } }], responses: { 200: { description: "Respuesta", schema: { type: "object", properties: { reply: { type: "string" }, toolsUsed: { type: "array", items: { type: "string" } } } } }, 401: errs[401] } },
    },
    "/api/auth/sign-up/email": { post: { tags: ["Auth"], summary: "Registro", parameters: [{ name: "body", in: "body", required: true, schema: { type: "object", properties: { name: { type: "string" }, email: { type: "string" }, password: { type: "string" } } } }], responses: { 200: { description: "OK" }, 400: errs[400] } } },
    "/api/auth/sign-in/email": { post: { tags: ["Auth"], summary: "Inicio de sesión", parameters: [{ name: "body", in: "body", required: true, schema: { type: "object", properties: { email: { type: "string" }, password: { type: "string" } } } }], responses: { 200: { description: "OK" }, 401: errs[401] } } },
    "/api/auth/sign-out": { post: { tags: ["Auth"], summary: "Cierre de sesión", responses: { 200: { description: "OK" } } } },
    "/api/auth/get-session": { get: { tags: ["Auth"], summary: "Sesión actual", responses: { 200: { description: "Sesión o null" } } } },
    "/api/auth/admin/list-users": { get: { tags: ["Admin"], summary: "Listar usuarios (admin)", security: secured, responses: { 200: { description: "Listado de usuarios" }, 401: errs[401], 403: errs[403] } } },
    "/api/auth/admin/set-role": { post: { tags: ["Admin"], summary: "Cambiar rol de usuario (admin)", security: secured, responses: { 200: { description: "OK" }, 401: errs[401], 403: errs[403] } } },
    "/api/auth/admin/list-user-sessions": { post: { tags: ["Admin"], summary: "Listar sesiones de un usuario (admin)", security: secured, responses: { 200: { description: "Sesiones activas" }, 401: errs[401], 403: errs[403] } } },
    "/api/auth/admin/revoke-user-session": { post: { tags: ["Admin"], summary: "Revocar una sesión (admin)", security: secured, responses: { 200: { description: "OK" }, 401: errs[401], 403: errs[403] } } },
    "/api/auth/admin/revoke-user-sessions": { post: { tags: ["Admin"], summary: "Revocar todas las sesiones de un usuario (admin)", security: secured, responses: { 200: { description: "OK" }, 401: errs[401], 403: errs[403] } } },
  },
  definitions: {
    Exercise: { type: "object", required: ["name", "muscleGroup", "difficulty"], properties: { name: { type: "string" }, description: { type: "string" }, muscleGroup: { type: "string", enum: ["pecho", "espalda", "piernas", "hombros", "brazos", "core", "cardio", "cuerpo completo"] }, difficulty: { type: "integer", minimum: 1, maximum: 5 }, requiresEquipment: { type: "boolean" }, imageUrl: { type: "string" }, active: { type: "boolean" } } },
    Routine: { type: "object", required: ["name", "level", "durationMinutes"], properties: { name: { type: "string" }, description: { type: "string" }, level: { type: "string", enum: ["principiante", "intermedio", "avanzado"] }, durationMinutes: { type: "integer", minimum: 5, maximum: 300 }, featured: { type: "boolean" }, exercises: { type: "array", items: { type: "string", description: "ObjectId de ejercicio" } } } },
  },
};
