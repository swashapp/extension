import { resolve } from "node:path";
import { createServer } from "vite";
import svgr from "vite-plugin-svgr";

import type { GlobalSetupContext } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    uiOrigin: string;
  }
}

// One Vite server for every UI test file, so parallel files do not each
// optimize dependencies into the same cache at once.
export default async function setup({ provide }: GlobalSetupContext) {
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    // Serves the app's fonts and images, as the built extension does.
    publicDir: resolve("public"),
    // The app imports SVGs from public through `~`, which Vite warns about on
    // every request; page errors still fail tests.
    logLevel: "error",
    cacheDir: resolve(".vite-ui-cache"),
    plugins: [
      {
        // In-page scripts reach the worker through the real helper, whose
        // runtime.sendMessage the browser stub answers.
        name: "inpage-helper",
        enforce: "pre",
        resolveId(id, importer) {
          if (
            id.endsWith("/test/ui/helper-stub.ts") &&
            importer?.includes("/src/core/scripts/")
          )
            return resolve("src/helper.ts");
        },
      },
      svgr(),
    ],
    resolve: {
      alias: [
        { find: "@/helper", replacement: resolve("test/ui/helper-stub.ts") },
        {
          find: "@/ui/components/recaptcha/recaptcha",
          replacement: resolve("test/ui/recaptcha-stub.tsx"),
        },
        {
          find: "webextension-polyfill",
          replacement: resolve("test/ui/browser-stub.ts"),
        },
        { find: "@", replacement: resolve("src") },
        { find: "~", replacement: resolve("public") },
      ],
    },
    server: { host: "127.0.0.1", port: 0, strictPort: false },
  });
  await server.listen();
  const address = server.httpServer!.address();
  if (!address || typeof address === "string")
    throw new Error("UI server did not start");
  provide("uiOrigin", `http://127.0.0.1:${address.port}`);
  return () => server.close();
}
