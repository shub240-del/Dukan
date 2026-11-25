import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

// `import.meta.dirname` is the ESM equivalent of __dirname (Node >= 20.11).
// Using it keeps this config loadable by Vite's native ESM config loader.
const root = import.meta.dirname;

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    reporters: ["default"],
  },
  resolve: {
    alias: {
      "@": resolve(root, "./src"),
    },
  },
});
