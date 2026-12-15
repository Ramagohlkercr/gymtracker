import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

export const API_URL: string = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/+$/, "");

export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [adminClient()],
  fetchOptions: { credentials: "include" },
});
