import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// In the monorepo, test against sibling sources (no build needed); the public mirror uses npm packages.
const sdk = fileURLToPath(new URL("../js/src/", import.meta.url));
const react = fileURLToPath(new URL("../react/src/index.ts", import.meta.url));
const alias = existsSync(sdk)
  ? [
      { find: /^@bivrotha\/sdk\/svelte$/, replacement: `${sdk}svelte/index.ts` },
      { find: /^@bivrotha\/sdk\/core$/, replacement: `${sdk}core/index.ts` },
      { find: /^@bivrotha\/sdk\/flags$/, replacement: `${sdk}flags/index.ts` },
      { find: /^@bivrotha\/sdk$/, replacement: `${sdk}index.ts` },
      { find: /^@bivrotha\/react$/, replacement: react },
    ]
  : [];

export default defineConfig({
  resolve: { alias },
  test: { environment: "happy-dom", include: ["test/**/*.test.ts"] },
});
