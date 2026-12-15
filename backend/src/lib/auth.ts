import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { env, isProd } from "../config/env.js";

// Better Auth persiste usuarios, sesiones y cuentas en las colecciones
// user, session, account y verification de la misma base de datos.
export const mongoClient = new MongoClient(env.MONGODB_URI);

export const auth = betterAuth({
  database: mongodbAdapter(mongoClient.db()),
  baseURL: env.BACKEND_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.FRONTEND_URL],
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
        },
      }
    : {}),
  // Todo usuario nuevo recibe el rol "user"; "admin" se asigna desde el panel o el seed.
  plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] })],
  // Frontend y backend viven en dominios distintos en producción.
  advanced: isProd ? { defaultCookieAttributes: { sameSite: "none", secure: true } } : {},
});
