import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";
export default [
  js.configs.recommended,
  {
    files: ["src/**/*.{js,mjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.browser,
    },
  },
  prettier,
];
Concept: li