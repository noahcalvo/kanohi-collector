import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  // As Next does, so a test can render a component.
  esbuild: { jsx: "automatic" },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // The database tests count who is waiting for a lock, so they can't share a database.
    fileParallelism: !process.env.TEST_DATABASE_URL,
  },
});
