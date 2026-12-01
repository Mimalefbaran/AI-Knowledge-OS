import tseslint from "typescript-eslint";

const sourceFiles = ["eslint.config.mjs", "scripts/**/*.mjs", "src/**/*.mjs", "tests/**/*.mjs"];

const qualityRules = {
  complexity: ["error", 10],
  "max-len": [
    "error",
    {
      code: 120,
      ignoreStrings: true,
      ignoreTemplateLiterals: true,
      ignoreUrls: true,
    },
  ],
  "max-lines": ["error", { max: 400, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": ["error", { max: 60, skipBlankLines: true, skipComments: true }],
  "max-params": ["error", 5],
  "no-constant-condition": "error",
  "no-eval": "error",
  "no-undef": "error",
  "no-unreachable": "error",
  "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
};

export default tseslint.config(
  {
    ignores: ["dist/**", "node_modules/**", "coverage/**", "docs/source/**", "design/**"],
  },
  ...tseslint.configs.recommended,
  {
    files: sourceFiles,
    languageOptions: {
      globals: {
        console: "readonly",
        process: "readonly",
      },
    },
    rules: qualityRules,
  },
);
