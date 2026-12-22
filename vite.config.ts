import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const target = env.VITE_API_TARGET || "http://localhost:4000";

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: Number(env.VITE_PORT || 5173),
      proxy: {
        "/api": target,
        "/uploads": target,
      },
    },
    preview: {
      port: Number(env.VITE_PORT || 4173),
      proxy: {
        "/api": target,
        "/uploads": target,
      },
    },
  };
});
