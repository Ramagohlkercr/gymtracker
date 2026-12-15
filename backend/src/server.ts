import mongoose from "mongoose";
import { app } from "./app.js";
import { env } from "./config/env.js";

await mongoose.connect(env.MONGODB_URI);
console.log("MongoDB conectado");
app.listen(env.PORT, () => console.log(`API en http://localhost:${env.PORT} (docs: /api/docs)`));
