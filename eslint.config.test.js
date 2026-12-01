// @vitest-environment node
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const eslint = new ESLint();

// Load the config and plugins outside the per-test timeout.
beforeAll(async () => {
  await eslint.calculateConfigForFile("src/app/AppProviders.tsx");
}, 15_000);

// Exercise the real config, so changes to globs/rules cannot silently open the boundary.
describe.each([
  ["auth", "certificates"],
  ["certificates", "auth"],
])("%s cannot depend on %s", (owner, other) => {
  it.each(["js", "jsx"])(
    "also rejects cross-feature imports in .%s",
    async (extension) => {
      const [result] = await eslint.lintText(
        `import '@/features/${other}/module';`,
        {
          filePath: `src/features/${owner}/components/Example.${extension}`,
        },
      );
      expect(result.messages.map(({ ruleId }) => ruleId)).toEqual([
        "@typescript-eslint/no-restricted-imports",
      ]);
    },
  );

  it.each([
    `@/features/${other}`,
    `@/features/${other}/state/module`,
    `../${other}/state/module`,
    `../../${other}/state/module`,
    `../../../features/${other}/state/module`,
    `@/features/${owner}/../${other}/state/module`,
  ])("rejects import path %s", async (source) => {
    const [result] = await eslint.lintText(`import '${source}';`, {
      filePath: `src/features/${owner}/hooks/use-example.ts`,
    });
    expect(result.messages.map(({ ruleId }) => ruleId)).toEqual([
      "@typescript-eslint/no-restricted-imports",
    ]);
  });

  it.each([
    `import type { Value } from '@/features/${other}/types/value.types'; export type { Value };`,
    `export { value } from '../${other}/module';`,
    `export * from '../../${other}/module';`,
    `export type { Value } from '@/features/${other}/types/value.types';`,
  ])("rejects type imports and re-exports: %s", async (code) => {
    const [result] = await eslint.lintText(code, {
      filePath: `src/features/${owner}/Example.tsx`,
    });
    expect(result.messages.map(({ ruleId }) => ruleId)).toEqual([
      "@typescript-eslint/no-restricted-imports",
    ]);
  });

  it.each([
    `@/features/${owner}/hooks/use-example`,
    "../state/module",
    "@/components/ui/Button",
    "@/lib/integration",
    "react",
    `@/features/${other}-helpers/module`,
  ])("allows own/shared dependency %s", async (source) => {
    const [result] = await eslint.lintText(`import '${source}';`, {
      filePath: `src/features/${owner}/components/Example.tsx`,
    });
    expect(result.messages).toEqual([]);
  });
});

it("allows the application to coordinate both features", async () => {
  const [result] = await eslint.lintText(
    "import '@/features/auth/state/AuthProvider'; import '@/features/certificates/state/CertificateSessionProvider';",
    { filePath: "src/app/AppProviders.tsx" },
  );
  expect(result.messages).toEqual([]);
});
