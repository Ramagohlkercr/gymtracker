import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("react-dom") || id.includes("react-router-dom") || id.includes("/react/")) return "vendor-react";
            if (id.includes("@reduxjs/toolkit") || id.includes("react-redux")) return "vendor-redux";
            if (id.includes("better-auth")) return "vendor-auth";
            if (id.includes("react-hook-form") || id.includes("@hookform") || id.includes("/zod/")) return "vendor-forms";
          }
        },
      },
    },
  },
});
