import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../config/env.js";
import { requireAdmin } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024 } });

export const uploadsRouter = Router();

// Sube la imagen a S3/R2 y devuelve solo la URL pública (que se guarda en la base).
uploadsRouter.post("/", requireAdmin, upload.single("image"), async (req, res) => {
  if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY || !env.S3_PUBLIC_URL) {
    throw new HttpError(503, "El almacenamiento de imágenes no está configurado");
  }
  const file = req.file;
  if (!file) throw new HttpError(400, "Falta el archivo 'image'");
  const ext = ALLOWED[file.mimetype];
  if (!ext) throw new HttpError(400, "Formato no permitido (usá JPG, PNG o WEBP)");

  const s3 = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
  });
  const key = `exercises/${randomUUID()}.${ext}`;
  await s3.send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: file.buffer, ContentType: file.mimetype }));
  res.status(201).json({ url: `${env.S3_PUBLIC_URL.replace(/\/$/, "")}/${key}` });
});
