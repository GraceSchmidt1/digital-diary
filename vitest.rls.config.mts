import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// RLS checks run against a real Supabase project, so they're separate from `npm test`.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["tests/rls/**/*.test.ts"],
    env: loadEnv("test", process.cwd(), ""), // reads .env, .env.local, .env.test(.local)
    testTimeout: 30_000,
  },
});
