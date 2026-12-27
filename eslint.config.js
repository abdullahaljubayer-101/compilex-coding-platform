import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["**/dist", "e2e/results", "e2e/playwright-report", "e2e/comparison", "e2e/emails"]),
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      // "const { secret, ...rest }" is the clearest way to leave something out.
      "@typescript-eslint/no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },
  {
    files: ["frontend/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat["recommended-latest"], reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["frontend/**/*.{ts,tsx}", "shared/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@supabase/*", "**/supabase*"], message: "The frontend talks only to our API." },
            { group: ["@compilex/backend*", "**/backend/**"], message: "Share types through shared/." },
          ],
        },
      ],
    },
  },
  {
    // Tests look into the answers of the API, whose shape is what they check.
    files: ["backend/tests/**/*.ts"],
    rules: {
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-return": "off",
    },
  },
  {
    // routes -> services -> ports. Only container.ts knows the adapters.
    files: ["backend/src/{http,services,ports,policies}/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["**/adapters/**"], message: "Use the interface from ports/ instead." }] },
      ],
    },
  },
  {
    files: ["backend/judge/runner/*.js"],
    languageOptions: { globals: globals.node, sourceType: "commonjs" },
  },
  {
    // Code of visitors must never run inside the API. Only the runner for development may start another process.
    files: ["backend/src/**/*.ts"],
    ignores: ["backend/src/adapters/runner/docker.ts"],
    rules: {
      "no-restricted-globals": ["error", "eval", "Function"],
      "no-new-func": "error",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        ...["vm", "child_process", "worker_threads", "cluster", "module"].flatMap((name) => [name, `node:${name}`]),
      ],
    },
  },
  {
    // These files hold a component and its style variants together, as shadcn/ui makes them.
    files: ["frontend/src/components/ui/*.tsx"],
    rules: { "react-refresh/only-export-components": "off" },
  },
);
