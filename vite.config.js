import { defineConfig } from "vite";

export default defineConfig({
  publicDir: "static",
  build: {
    emptyOutDir: false,
    lib: {
      entry: "frontend/browser-export.worker.js",
      formats: ["es"],
      fileName: () => "browser-export.worker.js",
    },
    outDir: "dist",
    target: "es2022",
  },
});
