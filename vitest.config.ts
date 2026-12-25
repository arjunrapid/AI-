import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { testTimeout: 30000, hookTimeout: 30000, env: { APP_SECRET: "test-secret-test-secret-test-secret-1", PGLITE_DIR: "memory://" } },
});
