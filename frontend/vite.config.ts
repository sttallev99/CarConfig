import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The dev server forwards /api and /ws to FastAPI, so the browser talks to one origin
// and we avoid CORS problems during development.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8000",
      "/ws": { target: "ws://localhost:8000", ws: true },
    },
  },
});
