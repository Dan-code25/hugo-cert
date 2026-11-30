# Hugo Certificate Generator

Internal certificate-generation application for **AWS Student Builder Groups–Hugo**.

## Current status

The React/TypeScript application, Tailwind integration, Lucide icons, and agreed folder skeleton are initialized. The rendered page is a static setup screen; authentication and certificate-generation features are not implemented yet.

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

| Command                | Purpose                                               |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Start the development server                          |
| `npm run typecheck`    | Check application and Vite configuration types        |
| `npm run build`        | Type-check and produce a production bundle in `dist/` |
| `npm run preview`      | Serve the production bundle locally after building    |
| `npm run format`       | Format project files with Prettier                    |
| `npm run format:check` | Check formatting without changing files               |

## Installed dependencies

| Area       | Direct packages                                                 |
| ---------- | --------------------------------------------------------------- |
| React      | `react`, `react-dom`                                            |
| Icons      | `lucide-react`                                                  |
| Build      | `vite`, `@vitejs/plugin-react`                                  |
| Types      | `typescript`, `@types/react`, `@types/react-dom`, `@types/node` |
| Styling    | `tailwindcss`, `@tailwindcss/vite`                              |
| Formatting | `prettier`                                                      |

Direct dependency versions are pinned in `package.json`; `package-lock.json` records the resolved dependency tree. Use npm consistently. Required transitive dependencies are installed with these packages.

Tailwind uses its Vite plugin and the CSS import in `src/styles/globals.css`. This baseline does not require a separate Tailwind or PostCSS configuration file.

Prettier uses `.prettierrc.json`: two-space indentation (`tabWidth: 2`, `useTabs: false`) and semicolons (`semi: true`). `.prettierignore` excludes generated files and installed skill materials.

## Project organization

| Location                     | Responsibility                                      |
| ---------------------------- | --------------------------------------------------- |
| `src/app/`                   | Application shell and eventual provider composition |
| `src/features/auth/`         | Reserved for organizer authentication               |
| `src/features/certificates/` | Reserved for certificate UI, state, and processing  |
| `src/components/ui/`         | Shared domain-independent UI                        |
| `src/lib/`                   | Application integrations                            |
| `public/fonts/`              | Future curated font assets and licenses             |
| `tests/e2e/`                 | Future browser workflow checks                      |
| `tests/fixtures/`            | Synthetic test inputs only                          |

Empty directories contain `.gitkeep` so Git retains the skeleton. Remove each marker when actual files occupy that directory. No placeholder providers, certificate functions, or fake integration modules have been created.

## Deferred work

Supabase SDK/configuration, routing, UI libraries, linting, testing tools, CSV parsing, PDF/font processing, and ZIP packaging require separate dependency planning before installation. There is no automated test suite or lint command yet; the current setup is checked through TypeScript, a production build, formatting checks, and browser inspection.

## Planning documents

- [Product requirements](docs/PRD.md)
- [Project structure and naming](docs/project-structure.md)
- [Setup implementation plan](docs/superpowers/plans/2026-11-30-initialize-app.md)
