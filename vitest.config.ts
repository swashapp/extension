import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts: the extension build plugins are not needed to
// run tests, and the build's `root: "src"` would hide the test folder.
export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
      "~": resolve(__dirname, "public"),
      // Every browser API call in tests goes to in-memory fakes.
      "webextension-polyfill": resolve(__dirname, "test/fakes/browser.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    exclude: ["test/ui/**", "**/node_modules/**"],
    setupFiles: ["test/setup.ts"],
    restoreMocks: true,
    unstubGlobals: true,
  },
});
