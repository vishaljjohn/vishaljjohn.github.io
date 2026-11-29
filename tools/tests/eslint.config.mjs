import globals from "globals";
export default [
  { files: ["src/**/*.js"], languageOptions: { ecmaVersion: 2022, sourceType: "script", globals: { ...globals.browser, spPreview: "readonly" } },
    rules: { "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }], "no-undef": "error", "no-redeclare": "error", "no-dupe-keys": "error", "no-unreachable": "error", "no-dupe-else-if": "error", "no-self-assign": "error", "no-constant-condition": "warn", "no-unsafe-finally": "error", "no-fallthrough": "warn" } },
  { files: ["src/**/*.mjs"], languageOptions: { ecmaVersion: 2022, sourceType: "module", globals: { ...globals.serviceworker } },
    rules: { "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }], "no-undef": "error" } },
];
