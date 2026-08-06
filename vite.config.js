import { defineConfig } from "vite";

export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: "frontend/browser-export.worker.js",
      formats: ["es"],
      fileName: () => "browser-export.worker.js",
    },
    outDir: "static",
    target: "es2022",
  },
});
