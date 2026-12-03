import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: { alias: { "@scripts": path("./scripts"), "@": path("./src") } },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      // Needs a seeded Supabase database. Files run one at a time because they share it.
      { extends: true, test: { name: "db", include: ["tests/integration/**/*.test.ts"], fileParallelism: false } },
    ],
  },
});
