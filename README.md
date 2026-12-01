# Hugo Certificate Generator

Internal certificate-generation application for **AWS Student Builder Groups–Hugo**.

## Current status

The starter shell has self-hosted Inter and approved design tokens. Phase 0 includes GitHub Actions CI, licensed certificate fonts, synthetic fixtures, and independently reviewed fidelity, capacity, and cancellation spikes. Local checks and hosted CI pass for the recorded scope, including the supplied Canva JPEG validation. Broader release validation remains documented, and Phase 1 requires owner approval. The rendered page is a static setup screen; authentication and certificate-generation workflows are not implemented yet.

## Requirements

- Node.js 22.12 or later within Node 22, or Node.js 24 or later. Setup was verified with Node 22.18.0.
- npm; setup uses npm 11.6.0.

## Local setup

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No environment variables or Supabase credentials are needed for the starter.

## Commands

| Command                | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Start the development server                              |
| `npm run typecheck`    | Check application and Vite configuration types            |
| `npm run build`        | Type-check and produce a production bundle in `dist/`     |
| `npm run preview`      | Serve the production bundle locally after building        |
| `npm run lint`         | Check JS/TS, React Hooks, and the feature import boundary |
| `npm run test`         | Run the Vitest suite once (no watch mode)                 |
| `npm run format`       | Format project files with Prettier                        |
| `npm run format:check` | Check formatting without changing files                   |

## Installed dependencies

| Area        | Direct packages                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| React       | `react`, `react-dom`                                                                                                            |
| Icons       | `lucide-react`                                                                                                                  |
| PDF and ZIP | `pdf-lib`, `@pdf-lib/fontkit`, `fflate`                                                                                         |
| Build       | `vite`, `@vitejs/plugin-react`                                                                                                  |
| Types       | `typescript`, `@types/react`, `@types/react-dom`, `@types/node`                                                                 |
| Styling     | `tailwindcss`, `@tailwindcss/vite`                                                                                              |
| Formatting  | `prettier`                                                                                                                      |
| Linting     | `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`                                                        |
| Testing     | `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`, `@testing-library/jest-dom` |

Direct dependency versions are pinned in `package.json`; `package-lock.json` records the resolved dependency tree. Use npm consistently. Required transitive dependencies are installed with these packages.

Tailwind uses its Vite plugin and the CSS import in `src/styles/globals.css`. This baseline does not require a separate Tailwind or PostCSS configuration file.

Prettier uses `.prettierrc.json`: two-space indentation (`tabWidth: 2`, `useTabs: false`) and semicolons (`semi: true`). `.prettierignore` excludes generated files and installed skill materials.

## Linting and tests

`eslint.config.js` uses recommended JavaScript, TypeScript, and React Hooks checks. The TypeScript-aware `no-restricted-imports` rule prevents direct static imports and re-exports between `auth` and `certificates`, including type-only imports, `@/` paths, and relative paths. Cross-feature coordination belongs in `src/app/`. This is a lexical import check, not a dependency graph audit; dynamic imports and indirect dependencies are outside this rule's scope.

`vite.config.ts` configures Vitest with jsdom and the same `@/` alias as the application. `tests/setup.ts` installs jest-dom matchers and cleans up rendered components after each test. Import `describe`, `it`, and `expect` from `vitest` explicitly; globals are not enabled. Focused tests live beside their source as `.test.ts` / `.test.tsx`; root tooling tests use `.test.js` and may select the Node environment. Browser E2E tooling remains deferred.

The persistent suite in `eslint.config.test.js` lints synthetic source through the real ESLint configuration to guard against alias/relative boundary bypasses, type imports, and re-exports while preserving same-feature/shared imports and application composition. The normal test command also runs fixture-integrity, font-URL, and fidelity checks, including shaped PDF text mapping and shallow-area fitting. Add component tests when observable behavior warrants them; the static starter screen does not need a smoke test. See [AGENTS.md](AGENTS.md) for the testing policy.

GitHub Actions runs formatting, lint, build (including type checking), and tests on pull requests and pushes to `main`. Hosted CI results must be checked on the PR; local passes alone do not satisfy the Phase 0 gate.

## Project organization

| Location                     | Responsibility                                       |
| ---------------------------- | ---------------------------------------------------- |
| `src/app/`                   | Application shell and eventual provider composition  |
| `src/features/auth/`         | Reserved for organizer authentication                |
| `src/features/certificates/` | Reserved for certificate UI, state, and processing   |
| `src/components/ui/`         | Shared domain-independent UI                         |
| `src/lib/`                   | Application integrations                             |
| `public/fonts/`              | Self-hosted Inter and curated fonts with OFL notices |
| `tests/e2e/`                 | Future browser workflow checks                       |
| `tests/fixtures/`            | Synthetic test inputs only                           |

Empty directories contain `.gitkeep` so Git retains the skeleton. Remove each marker when actual files occupy that directory. No placeholder providers, certificate functions, or fake integration modules have been created.

The Phase 0 fixture documentation describes the synthetic CSV and image inputs, their regeneration commands, and the fixture integrity check. [Synthetic certificate fixtures](tests/fixtures/README.md)

The [P0-6 fidelity report](docs/p0-6-fidelity.md) documents reproducible browser/PDF comparisons, the approved font repertoire exception, and rendering limitations. The [supplied Canva JPEG validation](docs/p0-6-canva-validation.md) passed local Chrome checks on A4 landscape and an exact-ratio custom page. Scratch tools under `spikes/` are excluded from the normal production entry point. They are technical validation, not the certificate-generation application. Broader exports, browser/device coverage and physical print quality remain outside the recorded checks.

The [P0-7 benchmark](docs/p0-7-benchmark.md) records standalone Chrome 100/500-certificate integrity, memory, timing, and cancellation evidence. Its dedicated-worker decision feeds Phase 3. OPFS is isolated synthetic benchmark scratch only; it is not an approved production storage design. Production ephemeral storage and ZIP64 packaging need separate decisions before Phase 3. The [integration checklist](docs/phase-0-integration.md) distinguishes verified local criteria from pending gates.

## Deferred work

Supabase SDK/configuration, routing, UI libraries, browser E2E tooling, and CSV parsing require separate dependency planning before installation. The PDF and ZIP packages are installed for the Phase 0 spikes.

## Planning documents

- [Product requirements](docs/PRD.md)
- [Project structure and naming](docs/project-structure.md)
- [Development roadmap and Phase 0 tracking](docs/development-plan.md)
- [UI design](docs/DESIGN.md)
- [Authentication and database boundary](docs/supabase-auth.md)
- [Setup implementation plan](docs/superpowers/plans/2026-11-30-initialize-app.md)
