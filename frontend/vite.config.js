import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      // Backend API
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
        ws: true,
      },
      // REMOVED /ws/desktop proxy entirely for dev mode
      // VNC only works inside Docker container
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
