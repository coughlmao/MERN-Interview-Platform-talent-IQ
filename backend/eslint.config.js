import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  // Ignore build output
  {
    ignores: ["dist/**", "coverage/**", "node_modules/**"],
  },

  // Basic JS recommended rules (safe + lightweight)
  js.configs.recommended,

  // Node globals
  {
    files: ["**/*.{js,ts}"],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },

  // TypeScript (NON-type-aware = no project parsing = no pain)
  {
    files: ["**/*.ts"],

    extends: [
      tseslint.configs.recommended, // NOT recommendedTypeChecked
    ],

    rules: {
      // keep only basic hygiene
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],

      // disable noisy stylistic rules
      "@typescript-eslint/no-inferrable-types": "off",
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
);
