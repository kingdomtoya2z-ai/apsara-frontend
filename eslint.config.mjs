import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import react from "eslint-plugin-react";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

/**
 * Lint config.
 *
 * Present primarily for `no-undef`. Four separate runtime ReferenceErrors
 * shipped through `next build` clean - `slugify`, `PAGE_SIZE`, `setLocation`
 * and `Suspense` were all used but never imported. With no config at all,
 * `next build` skips linting entirely, so a missing import is only ever
 * discovered by clicking the broken page. This makes the build fail instead.
 */
export default [
  {
    ignores: [
      ".next/**",
      ".next-check/**",
      "node_modules/**",
      "public/**",
    ],
  },
  ...compat.extends("next/core-web-vitals"),
  {
    // react/jsx-no-undef is the rule that actually covers this bug class.
    // `no-undef` does not inspect JSX identifiers, so a component used in
    // markup but never imported passes `no-undef` cleanly - verified by
    // deleting an import and watching the rule stay silent.
    files: ["**/*.{js,jsx}"],
    plugins: { react },
    settings: { react: { version: "detect" } },
    rules: {
      "react/jsx-no-undef": "error",

      // Undefined identifiers in plain code, not just markup.
      "no-undef": "error",

      // An unused import is usually a leftover from a refactor, and is the
      // mirror image of the bug above. Kept as a warning so it does not block
      // the build on cosmetic issues.
      "no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
];
