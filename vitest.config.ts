import { defineConfig } from "vitest/config";
process.env.DYNAMODB_TABLE = "mock-table";
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    coverage: {
      reporter: ["html", "text"],
    },
    include: ["src/**/*.test.ts"],
  },
});
