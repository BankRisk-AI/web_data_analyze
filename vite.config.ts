/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /api is proxied to the loading module (python -m eba_ingest serve, port 8000 by default).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": { target: process.env.API_TARGET ?? "http://localhost:8000", changeOrigin: false } } },
  test: { environment: "jsdom", globals: true, setupFiles: ["./src/test/setup.ts"], css: { include: [/\.css\?raw$/] } },
});
