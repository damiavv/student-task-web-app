import { defineConfig } from "vitest/config";

// Run through scripts/vitest.mjs (see the note there about Windows drive letters).
export default defineConfig({
  test: {
    include: ["tests/**/*.test.js"],
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
