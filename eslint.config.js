import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  { ignores: ["dist/**", ".agents/**", ".superpowers/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  ...[
    ["auth", "certificates"],
    ["certificates", "auth"],
  ].map(([owner, other]) => ({
    files: [`src/features/${owner}/**/*.{js,jsx,ts,tsx}`],
    rules: {
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              // Match path segments at any depth, including relative and alias detours.
              regex: `^(?:@/|\\.{1,2}/)(?:.*/)?${other}(?:/|$)`,
              caseSensitive: true,
              message: "Coordinate auth and certificates in src/app instead.",
            },
          ],
        },
      ],
    },
  })),
];
