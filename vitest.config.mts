import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "server-only": "next/dist/compiled/server-only/empty.js",
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
