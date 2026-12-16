# GymTracker

Aplicación web full stack para gestionar **ejercicios** y **rutinas de entrenamiento**. Cualquier visitante puede explorar las rutinas y los ejercicios publicados; los administradores gestionan el catálogo desde un panel privado (alta, modificación y baja), y los usuarios registrados pueden consultar a un asistente conversacional con IA que responde en base a los datos de la aplicación.

Trabajo Práctico Final — Metodologías y Desarrollos Web (UAI, 2026).

## Integrantes

| Integrante | Modelo a cargo |
| --- | --- |
| Ramiro Gohlke | `Exercise` (ejercicios) |
| Martin Enrique Pairetti | `Routine` (rutinas) |

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod |
| Base de datos | MongoDB Atlas (NoSQL) |
| Autenticación | Better Auth (email/contraseña y Google, plugin `admin` para roles y sesiones) |
| Frontend | React, Vite, TypeScript, React Router, React Hook Form, Zod |
| Estado global | Redux Toolkit y RTK Query |
| Almacenamiento de imágenes | Cloudflare R2 / Amazon S3 |
| Agente LLM | Google Gemini / Anthropic API con _tool use_ |
| Documentación de la API | Swagger 2.0 (`/api/docs`) |

## Arquitectura

```
frontend/ (React SPA)  ──HTTP + cookie de sesión──▶  backend/ (Express API REST)  ──▶  MongoDB Atlas
                                                         ├─ /api/auth/*       Better Auth
                                                         ├─ /api/exercises    CRUD (baja lógica y física)
                                                         ├─ /api/routines     CRUD (baja física)
                                                         ├─ /api/uploads      imágenes → S3/R2
                                                         ├─ /api/agent/chat   agente LLM (tool use)
                                                         ├─ /api/stats        métricas admin
                                                         ├─ /api/health       estado y features activas
                                                         └─ /api/docs         Swagger 2.0
```

Flujo de un dato: formulario (React Hook Form + Zod) → RTK Query → ruta Express → middleware (`attachSession`, `requireAdmin`) → controlador (validación Zod) → modelo Mongoose → MongoDB.

Roles: todo usuario registrado recibe `user`. Las operaciones de escritura exigen rol `admin` (401 sin sesión, 403 sin permisos). Si una sesión es revocada desde el panel de administración, el cliente detecta el `401` y sincroniza el cierre de sesión automáticamente.

## Funcionalidades opcionales implementadas

Inicio de sesión con Google, paginación (`?page=&limit=`), panel de usuarios/roles/sesiones, agente LLM (con búsqueda de ejercicios, rutinas y recomendación por duración/equipamiento), API documentada con Swagger 2.0 e imágenes en almacenamiento externo. Además incluye modo entrenamiento en vivo con cronómetro y checklist en el detalle de cada rutina.

## Requisitos previos

- Node.js 20 o superior
- Una base MongoDB (se recomienda un cluster gratuito de MongoDB Atlas)
- Opcionales: credenciales OAuth de Google, un bucket S3/R2 y una API key de Anthropic

## Ejecución local

```bash
git clone https://github.com/Ramagohlkercr/gymtracker.git
cd gymtracker

# Backend
cd backend
cp .env.example .env      # completar los valores
npm install
npm run seed              # datos de ejemplo + usuarios de prueba
npm run dev               # http://localhost:4000  (docs en /api/docs)

# Frontend (otra terminal)
cd frontend
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

Usuarios creados por el seed: `admin@gymtracker.test` (admin) y `user@gymtracker.test` (user). Las contraseñas se definen con `SEED_ADMIN_PASSWORD` y `SEED_USER_PASSWORD` en `backend/.env`; si no se definen, el seed usa valores por defecto que figuran en `backend/src/scripts/seed.ts` y deben cambiarse en producción.

## Variables de entorno

### Backend (`backend/.env.example`)

| Variable | Descripción |
| --- | --- |
| `NODE_ENV` | `development` o `production` (en producción las cookies son `SameSite=None; Secure`) |
| `PORT` | Puerto del servidor (por defecto 4000) |
| `BACKEND_URL` | URL pública del backend |
| `FRONTEND_URL` | URL pública del frontend (origen permitido por CORS y por Better Auth) |
| `MONGODB_URI` | Cadena de conexión a MongoDB |
| `BETTER_AUTH_SECRET` | Secreto aleatorio de 32+ caracteres |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Credenciales OAuth de Google (opcional) |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | Almacenamiento de imágenes (opcional) |
| `ANTHROPIC_API_KEY`, `AGENT_MODEL` | Agente LLM con Anthropic (opcional; por defecto `claude-sonnet-4-5-20250929`) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Agente LLM con Google Gemini gratuito (opcional; por defecto `gemini-3.5-flash-lite`) |
| `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` | Contraseñas de los usuarios del seed (opcional) |

### Frontend (`frontend/.env.example`)

| Variable | Descripción |
| --- | --- |
| `VITE_API_URL` | URL pública del backend |

## Despliegue

El repositorio incluye un Blueprint en `render.yaml` para desplegar backend y frontend en Render, o podés configurarlos manualmente:

1. **Base de datos**: crear un cluster en MongoDB Atlas y permitir el acceso desde las IP del proveedor (`0.0.0.0/0` en un TP).
2. **Backend** (Render, Web Service): root `backend`, build `npm install --include=dev && npm run build` (para incluir TypeScript aun con `NODE_ENV=production`), start `npm start`, health check `/api/health`. Cargar `NODE_ENV=production`, `MONGODB_URI`, `BETTER_AUTH_SECRET` y `FRONTEND_URL` (Render define `RENDER_EXTERNAL_URL` automáticamente como fallback de `BACKEND_URL`).
3. **Frontend** (Render Static Site o Vercel): root `frontend`, build `npm install --include=dev && npm run build`, salida `dist`. Definir `VITE_API_URL` con la URL del backend. Ya incluye reglas para que las rutas del SPA funcionen al recargar (`render.yaml`, `vercel.json` y `public/_redirects`).
4. **Google**: en Google Cloud Console agregar como URI de redirección autorizada `<BACKEND_URL>/api/auth/callback/google`.
5. **Datos**: ejecutar `npm run seed` una vez apuntando a la base de producción (`MONGODB_URI` de producción) para cargar los datos de ejemplo y los usuarios de prueba.

## API

La documentación interactiva está en `/api/docs`. Resumen de los recursos:

| Acción | Método | Ruta | Acceso |
| --- | --- | --- | --- |
| Listar | GET | `/api/<recurso>?page=&limit=&search=` | Público |
| Obtener | GET | `/api/<recurso>/:id` | Público |
| Crear | POST | `/api/<recurso>` | Admin |
| Modificar | PUT / PATCH | `/api/<recurso>/:id` | Admin |
| Eliminar | DELETE | `/api/<recurso>/:id` | Admin |

`<recurso>` es `exercises` o `routines`. En `exercises`, DELETE realiza baja **lógica** (`active=false`) y `?hard=true` baja **física**; en `routines` la baja es física.
