import { defineConfig } from "vite";
export default defineConfig({
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  logLevel: "error",
  base: "./",
  build: {
    outDir: "assets",
    emptyOutDir: true,
    lib: {
      entry: "main.tsx",
      formats: ["iife"],
      name: "Chemistry",
      fileName: () => "study.js",
      cssFileName: "study",
    },
    target: "es2022",
  },
});
