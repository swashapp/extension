import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/ui/**/*.test.ts"],
    globalSetup: ["test/ui/global-setup.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
  },
  resolve: { alias: { "@": resolve("src"), "~": resolve("public") } },
});
